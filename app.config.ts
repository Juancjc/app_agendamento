import type { ConfigContext } from 'expo/config';

// O Expo lê o app.json primeiro e entrega tudo em `config`.
// Aqui só acrescentamos a chave do Google Maps, que vem do .env (o .env não vai para o Git).
export default ({ config }: ConfigContext) => ({
  ...config,
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      googleMaps: {
        apiKey: process.env.GOOGLE_MAPS_API_KEY,
      },
    },
  },
});
