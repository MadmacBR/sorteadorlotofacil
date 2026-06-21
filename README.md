# Weather Dashboard

Este é um dashboard meteorológico simples (frontend estático) que busca dados da API pública Open-Meteo (sem necessidade de chave/API key).

O que está incluído:
- index.html — interface simples em HTML
- styles.css — estilos
- app.js — lógica de busca e renderização (usa Geocoding e Weather da Open-Meteo)

Como executar localmente

1. Clone o repositório

   git clone https://github.com/MadmacBR/sorteadorlotofacil
   cd sorteadorlotofacil

2. Abra localmente

   - Opção rápida: abra index.html no navegador (funciona em muitos casos, mas fetch pode ser bloqueado por CORS quando aberto via file:// em alguns navegadores).

   - Recomendo rodar um servidor local simples, por exemplo com Python:

     python3 -m http.server 8000

     e abra http://localhost:8000

Como funciona

- A busca por cidade usa a Geocoding API pública: https://geocoding-api.open-meteo.com
- A previsão atual e horária vem de: https://api.open-meteo.com
- Não é necessária nenhuma chave de API.

Observações e melhorias possíveis

- Adicionar cache/localStorage para resultados
- Melhorar tratamento de erros e UI (indicador de loading)
- Suportar unidades (°C/°F) e mais parâmetros (vento, pressão, etc.)

Licença: MIT
