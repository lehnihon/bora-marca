// Ambiente de teste: API local fixa (o padrão de desenvolvimento), sem rede real.
process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';
import '../lib/platform/window-events';
