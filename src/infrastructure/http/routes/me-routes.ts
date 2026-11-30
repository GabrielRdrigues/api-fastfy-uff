import { Router } from 'express';
import { validateRequest } from '@infrastructure/http/middlewares/validateRequest';
import { captureIdParamsSchema } from '@infrastructure/http/schemas/authSchemas';
import { capturePokemonSchema } from '@infrastructure/http/schemas/trainerSchemas';
import { makeMeController } from '@main/factories/makeMeController.factory';
import { ensureAuthenticated } from '@main/factories/makeSecurityProviders.factory';

const meRouter = Router();
const meController = makeMeController();

// Todas as rotas /me precisam de token.
meRouter.use(ensureAuthenticated);

meRouter.get('/team', (req, res) => {
  /*
    #swagger.tags = ['Meu time']
    #swagger.summary = 'Lista o time do treinador autenticado'
    #swagger.security = [{ "bearerAuth": [] }]
    #swagger.responses[200] = { description: 'Time atual.', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Pokemon' } } } } }
    #swagger.responses[401] = { description: 'Não autenticado.' }
  */
  return meController.team(req, res);
});

meRouter.post('/team/catch', validateRequest({ body: capturePokemonSchema }), (req, res) => {
  /*
      #swagger.tags = ['Meu time']
      #swagger.summary = 'Captura um Pokémon para o treinador do token JWT'
      #swagger.security = [{ "bearerAuth": [] }]
      #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CapturePokemonDto' } } } }
      #swagger.responses[201] = { description: 'Pokémon capturado.', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string' }, data: { $ref: '#/components/schemas/Pokemon' } } } } } }
      #swagger.responses[400] = { description: 'Dados inválidos.' }
      #swagger.responses[401] = { description: 'Não autenticado.' }
      #swagger.responses[404] = { description: 'Pokémon não encontrado na PokéAPI.' }
      #swagger.responses[409] = { description: 'Time cheio (6 Pokémon).' }
      #swagger.responses[503] = { description: 'PokéAPI indisponível.' }
    */
  return meController.catch(req, res);
});

meRouter.delete(
  '/team/:captureId',
  validateRequest({ params: captureIdParamsSchema }),
  (req, res) => {
    /*
      #swagger.tags = ['Meu time']
      #swagger.summary = 'Solta um Pokémon (só o dono autenticado ou um ADMIN)'
      #swagger.description = 'O Pokémon sai do time e continua cadastrado, sem treinador.'
      #swagger.security = [{ "bearerAuth": [] }]
      #swagger.responses[200] = { description: 'Pokémon solto.', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string' }, data: { $ref: '#/components/schemas/Pokemon' } } } } } }
      #swagger.responses[401] = { description: 'Não autenticado.' }
      #swagger.responses[403] = { description: 'O Pokémon pertence a outro treinador.' }
      #swagger.responses[404] = { description: 'Pokémon não encontrado.' }
      #swagger.responses[409] = { description: 'O Pokémon não está em nenhum time.' }
    */
    return meController.release(req, res);
  },
);

export default meRouter;
