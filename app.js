// app.js — usa Open-Meteo (sem API key) e Geocoding API pública
// Endpoints:
// Geocoding: https://geocoding-api.open-meteo.com/v1/search?name={CITY}&count=5&language=pt
// Weather: https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current_weather=true&hourly=temperature_2m,relativehumidity_2m,precipitation&timezone=auto

const els = {
  input: document.getElementById('city-input'),
  searchBtn: document.getElementById('search-btn'),
  locBtn: document.getElementById('loc-btn'),
  message: document.getElementById('message'),
  currentCard: document.getElementById('current'),
  hourlyCard: document.getElementById('hourly'),
  locationName: document.getElementById('location-name'),
  temp: document.getElementById('temp'),
  desc: document.getElementById('desc'),
  wind: document.getElementById('wind'),
  windDir: document.getElementById('wind-dir'),
  humidity: document.getElementById('humidity'),
  pressure: document.getElementById('pressure'),
  hourlyList: document.getElementById('hourly-list')
}

function setMessage(msg, isError = false){
  els.message.textContent = msg;
  els.message.style.color = isError ? '#fda4af' : '';
}

async function geocode(city){
  const q = encodeURIComponent(city);
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${q}&count=5&language=pt`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Falha na geocodificação');
  const data = await res.json();
  return data.results || [];
}

async function fetchWeather(lat, lon){
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,relativehumidity_2m,precipitation&timezone=auto`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Falha ao buscar clima');
  return res.json();
}

function formatTime(t){
  try{ return new Date(t).toLocaleString(undefined, {hour: '2-digit', minute: '2-digit', day: '2-digit', month:'2-digit'}); } catch(e){return t}
}

function degToCompass(num){
  const val = Math.floor((num / 22.5) + 0.5);
  const arr = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  return arr[(val % 16)];
}

function renderCurrent(location, weather, hourly){
  els.locationName.textContent = `${location.name}${location.country ? ', ' + location.country : ''}`;
  els.temp.textContent = `${weather.temperature}°C`;
  els.desc.textContent = `Velocidade do vento: ${weather.windspeed} m/s`;
  els.wind.textContent = `${weather.windspeed} m/s`;
  els.windDir.textContent = degToCompass(weather.winddirection);
  // humidity/pressure not available in current_weather from Open-Meteo; try hourly at current hour
  const nowIso = new Date(weather.time).toISOString().slice(0,16); // YYYY-MM-DDTHH:MM
  // find closest index in hourly.time
  const idx = hourly.time.findIndex(t => t.startsWith(weather.time.slice(0,13)));
  if(idx !== -1){
    const hum = hourly.relativehumidity_2m[idx];
    els.humidity.textContent = `${hum}%`;
  } else {
    els.humidity.textContent = '—';
  }

  els.currentCard.classList.remove('hidden');
}

function renderHourly(hourly){
  els.hourlyList.innerHTML = '';
  const times = hourly.time;
  const temps = hourly.temperature_2m;
  const hums = hourly.relativehumidity_2m || [];
  const prec = hourly.precipitation || [];
  const now = Date.now();
  // Show next 24 hours from now
  for(let i=0;i<times.length;i++){
    const t = new Date(times[i]);
    if(t.getTime() < now) continue;
    const item = document.createElement('div');
    item.className = 'hour-item';
    item.innerHTML = `<div class="hour">${t.toLocaleString(undefined,{hour:'2-digit',day:'2-digit',month:'2-digit'})}</div>
                      <div class="t">${Math.round(temps[i])}°C</div>
                      <div class="h">${hums[i] ? hums[i] + '%' : '—'}</div>
                      <div class="p">${prec[i] ? prec[i] + ' mm' : '—'}</div>`;
    els.hourlyList.appendChild(item);
    if(els.hourlyList.children.length >= 24) break;
  }
  if(els.hourlyList.children.length) els.hourlyCard.classList.remove('hidden');
}

async function searchCityName(){
  const city = els.input.value.trim();
  if(!city){ setMessage('Informe uma cidade.', true); return; }
  setMessage('Buscando coordenadas...');
  try{
    const results = await geocode(city);
    if(!results.length) { setMessage('Cidade não encontrada.', true); return; }
    const loc = results[0];
    setMessage(`Usando: ${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''} (${loc.latitude.toFixed(3)}, ${loc.longitude.toFixed(3)})`);
    const weatherData = await fetchWeather(loc.latitude, loc.longitude);
    renderCurrent(loc, weatherData.current_weather, weatherData.hourly);
    renderHourly(weatherData.hourly);
  }catch(err){
    console.error(err);
    setMessage('Erro: '+err.message, true);
  }
}

async function useMyLocation(){
  if(!navigator.geolocation){ setMessage('Geolocalização não suportada pelo navegador.', true); return; }
  setMessage('Obtendo localização...');
  navigator.geolocation.getCurrentPosition(async (pos)=>{
    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;
    try{
      setMessage(`Buscando clima para ${lat.toFixed(3)}, ${lon.toFixed(3)}...`);
      // try reverse geocoding to get name
      const rev = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&language=pt`);
      const revData = await rev.json();
      const loc = (revData && revData.address) ? { name: revData.address.city || revData.address.town || revData.address.village || revData.address.county || 'Local', country: revData.address.country } : { name: 'Local', country: '' };
      const weatherData = await fetchWeather(lat, lon);
      renderCurrent(loc, weatherData.current_weather, weatherData.hourly);
      renderHourly(weatherData.hourly);
      setMessage('Pronto.');
    } catch(e){ setMessage('Erro: '+e.message, true); }
  }, (err)=>{ setMessage('Falha ao obter localização: '+err.message, true); });
}

// events
els.searchBtn.addEventListener('click', searchCityName);
els.input.addEventListener('keypress', (e)=>{ if(e.key === 'Enter') searchCityName(); });
els.locBtn.addEventListener('click', useMyLocation);

// small helper to avoid errors when hourly keys missing
// ensure hourly arrays exist

