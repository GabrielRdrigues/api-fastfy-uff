import { config } from 'dotenv';

// Carrega o .env.test antes de qualquer import da API. Não sobrescreve variáveis
// que já existem, então no CI valem as do workflow.
config({ path: '.env.test', quiet: true });
