import { HelmetOptions } from 'helmet';

export const helmetOptions: HelmetOptions = {
  // tira o X-Powered-By: Express
  hidePoweredBy: true,
  // HTTPS por 1 ano
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  // não deixa abrir em iframe (clickjacking)
  frameguard: { action: 'deny' },
  noSniff: true,
  // liberado o inline pro Swagger funcionar
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      // sem isso o Swagger quebra em http
      upgradeInsecureRequests: null,
    },
  },
};
