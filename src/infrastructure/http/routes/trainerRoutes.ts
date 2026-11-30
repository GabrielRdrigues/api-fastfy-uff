import { Router } from 'express';
import { makeTrainerController } from '@main/factories/makeTrainerController.factory';
import { validateRequest } from '@infrastructure/http/middlewares/validateRequest';
import {
  capturePokemonSchema,
  trainerCaptureParamsSchema,
  trainerIdParamsSchema,
  updateTrainerSchema,
} from '@infrastructure/http/schemas/trainerSchemas';
import { updateRoleSchema } from '@infrastructure/http/schemas/authSchemas';
import { ensureRole, ensureSelfOrRole } from '@infrastructure/http/middlewares/ensure-role';
import { ensureAuthenticated } from '@main/factories/makeSecurityProviders.factory';
import { PRIVILEGED_ROLES } from '@domain/entities/Role';

const trainerRouter = Router();
const trainerController = makeTrainerController();

trainerRouter.get('/', (req, res) => {
  /*
    #swagger.tags = ['Treinadores']
    #swagger.summary = 'Lista os treinadores cadastrados'
    #swagger.responses[200] = {
      description: 'Lista de treinadores.',
      content: { 'application/json': { schema: {
        type: 'array', items: { $ref: '#/components/schemas/Trainer' }
      } } }
    }
  */
  return trainerController.list(req, res);
});

trainerRouter.get(
  '/:trainerId/achievements',
  validateRequest({ params: trainerCaptureParamsSchema }),
  (req, res) => {
    /*
      #swagger.tags = ['Treinadores']
      #swagger.summary = 'Lista conquistas permanentes e progresso do treinador'
      #swagger.parameters['trainerId'] = { in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
      #swagger.responses[200] = { description: 'Conquistas desbloqueadas e bloqueadas.', content: { 'application/json': { schema: { $ref: '#/components/schemas/TrainerAchievements' } } } }
      #swagger.responses[400] = { description: 'UUID inválido.' }
      #swagger.responses[404] = { description: 'Treinador não encontrado.' }
    */
    return trainerController.achievements(req, res);
  },
);

trainerRouter.get(
  '/:trainerId/team',
  validateRequest({ params: trainerCaptureParamsSchema }),
  (req, res) => {
    /*
      #swagger.tags = ['Treinadores']
      #swagger.summary = 'Lista o time atual do treinador'
      #swagger.parameters['trainerId'] = { in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
      #swagger.responses[200] = { description: 'Time atual, com até seis Pokémon.', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Pokemon' } } } } }
      #swagger.responses[404] = { description: 'Treinador não encontrado.' }
    */
    return trainerController.team(req, res);
  },
);

trainerRouter.post(
  '/:trainerId/captures',
  ensureAuthenticated,
  ensureSelfOrRole('trainerId', ['ADMIN']),
  validateRequest({
    params: trainerCaptureParamsSchema,
    body: capturePokemonSchema,
  }),
  (req, res) => {
    /*
      #swagger.tags = ['Treinadores']
      #swagger.summary = 'Captura um Pokémon consultando a PokéAPI (dono ou ADMIN)'
      #swagger.security = [{ "bearerAuth": [] }]
      #swagger.responses[401] = { description: 'Não autenticado.' }
      #swagger.responses[403] = { description: 'Treinador diferente do usuário autenticado.' }
      #swagger.parameters['trainerId'] = { in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
      #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CapturePokemonDto' } } } }
      #swagger.responses[201] = { description: 'Pokémon capturado e associado ao treinador.', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string', example: 'Pokémon capturado com sucesso!' }, data: { $ref: '#/components/schemas/Pokemon' } } } } } }
      #swagger.responses[404] = { description: 'Treinador ou Pokémon não encontrado.' }
      #swagger.responses[409] = { description: 'O treinador já possui seis Pokémons.' }
      #swagger.responses[503] = { description: 'PokéAPI temporariamente indisponível.' }
    */
    return trainerController.capture(req, res);
  },
);

trainerRouter.get('/:id', validateRequest({ params: trainerIdParamsSchema }), (req, res) => {
  /*
    #swagger.tags = ['Treinadores']
    #swagger.summary = 'Busca um treinador pelo UUID'
    #swagger.parameters['id'] = {
      in: 'path', required: true, schema: { type: 'string', format: 'uuid' }
    }
    #swagger.responses[200] = {
      description: 'Treinador encontrado.',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Trainer' } } }
    }
    #swagger.responses[400] = { description: 'UUID inválido.' }
    #swagger.responses[404] = { description: 'Treinador não encontrado.' }
  */
  return trainerController.getById(req, res);
});

trainerRouter.put(
  '/:id',
  ensureAuthenticated,
  ensureSelfOrRole('id', ['ADMIN']),
  validateRequest({ params: trainerIdParamsSchema, body: updateTrainerSchema }),
  (req, res) => {
    /*
    #swagger.tags = ['Treinadores']
    #swagger.summary = 'Atualiza um treinador preservando os campos omitidos (dono ou ADMIN)'
    #swagger.security = [{ "bearerAuth": [] }]
    #swagger.responses[401] = { description: 'Não autenticado.' }
    #swagger.responses[403] = { description: 'Sem permissão para alterar este treinador.' }
    #swagger.parameters['id'] = {
      in: 'path', required: true, schema: { type: 'string', format: 'uuid' }
    }
    #swagger.requestBody = {
      required: true,
      content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateTrainerDto' } } }
    }
    #swagger.responses[200] = {
      description: 'Treinador atualizado.',
      content: { 'application/json': { schema: {
        type: 'object', properties: {
          message: { type: 'string' }, data: { $ref: '#/components/schemas/Trainer' }
        }
      } } }
    }
    #swagger.responses[400] = { description: 'UUID ou dados inválidos.' }
    #swagger.responses[404] = { description: 'Treinador não encontrado.' }
    #swagger.responses[409] = { description: 'E-mail já cadastrado.' }
  */
    return trainerController.update(req, res);
  },
);

trainerRouter.delete(
  '/:id',
  ensureAuthenticated,
  ensureSelfOrRole('id', ['ADMIN']),
  validateRequest({ params: trainerIdParamsSchema }),
  (req, res) => {
    /*
      #swagger.tags = ['Treinadores']
      #swagger.summary = 'Remove o treinador e deixa seus Pokémons selvagens (dono ou ADMIN)'
      #swagger.security = [{ "bearerAuth": [] }]
      #swagger.responses[401] = { description: 'Não autenticado.' }
      #swagger.responses[403] = { description: 'Sem permissão para remover este treinador.' }
      #swagger.responses[204] = { description: 'Treinador removido.' }
      #swagger.responses[404] = { description: 'Treinador não encontrado para exclusão' }
    */
    return trainerController.delete(req, res);
  },
);

trainerRouter.patch(
  '/:id/role',
  ensureAuthenticated,
  ensureRole(PRIVILEGED_ROLES),
  validateRequest({ params: trainerIdParamsSchema, body: updateRoleSchema }),
  (req, res) => {
    /*
      #swagger.tags = ['Treinadores']
      #swagger.summary = 'Altera o papel de acesso (RBAC: apenas GYM_LEADER ou ADMIN)'
      #swagger.description = 'GYM_LEADER define USER ou GYM_LEADER; apenas ADMIN concede ou remove ADMIN. Ninguém altera o próprio papel. O treinador alterado precisa fazer login de novo.'
      #swagger.security = [{ "bearerAuth": [] }]
      #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateRoleDto' } } } }
      #swagger.responses[200] = { description: 'Papel atualizado.', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string' }, data: { $ref: '#/components/schemas/Trainer' } } } } } }
      #swagger.responses[400] = { description: 'UUID ou papel inválido.' }
      #swagger.responses[401] = { description: 'Não autenticado.' }
      #swagger.responses[403] = { description: 'Papel sem permissão para esta ação.' }
      #swagger.responses[404] = { description: 'Treinador não encontrado.' }
    */
    return trainerController.updateRole(req, res);
  },
);

export default trainerRouter;
