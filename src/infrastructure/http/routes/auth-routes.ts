import { Router } from 'express';
import { validateRequest } from '@infrastructure/http/middlewares/validateRequest';
import {
  loginSchema,
  refreshTokenSchema,
  registerSchema,
} from '@infrastructure/http/schemas/authSchemas';
import { makeAuthController } from '@main/factories/makeAuthController.factory';
import { makeAuthAdvancedController } from '@main/factories/makeAuthAdvancedController.factory';
import { ensureAuthenticated } from '@main/factories/makeSecurityProviders.factory';

const authRouter = Router();
const authController = makeAuthController();
const authAdvancedController = makeAuthAdvancedController();

authRouter.post('/register', validateRequest({ body: registerSchema }), (req, res) => {
  /*
      #swagger.tags = ['Autenticação']
      #swagger.summary = 'Cadastra um treinador com senha criptografada (bcrypt)'
      #swagger.description = 'O papel é sempre USER; um campo role enviado no corpo é ignorado.'
      #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterDto' } } } }
      #swagger.responses[201] = { description: 'Treinador cadastrado (sem senha na resposta).', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string' }, data: { $ref: '#/components/schemas/Trainer' } } } } } }
      #swagger.responses[400] = { description: 'Dados inválidos.' }
      #swagger.responses[409] = { description: 'E-mail já cadastrado.' }
      #swagger.responses[429] = { description: 'Muitas tentativas em pouco tempo.' }
    */
  return authController.register(req, res);
});

authRouter.post('/login', validateRequest({ body: loginSchema }), (req, res) => {
  /*
    #swagger.tags = ['Autenticação']
    #swagger.summary = 'Autentica e emite JWT (Bearer) e refresh token'
    #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginDto' } } } }
    #swagger.responses[200] = { description: 'Autenticado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } } } }
    #swagger.responses[400] = { description: 'Dados inválidos.' }
    #swagger.responses[401] = { description: 'Credenciais inválidas.' }
    #swagger.responses[429] = { description: 'Muitas tentativas de autenticação.' }
  */
  return authController.login(req, res);
});

authRouter.post('/refresh-token', validateRequest({ body: refreshTokenSchema }), (req, res) => {
  /*
      #swagger.tags = ['Autenticação']
      #swagger.summary = 'Renova a sessão (rotação: o refresh token usado é queimado)'
      #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RefreshTokenDto' } } } }
      #swagger.responses[200] = { description: 'Novo par de tokens.', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthTokens' } } } }
      #swagger.responses[400] = { description: 'Dados inválidos.' }
      #swagger.responses[401] = { description: 'Refresh token inválido, expirado ou já utilizado.' }
      #swagger.responses[429] = { description: 'Muitas tentativas de autenticação.' }
    */
  return authAdvancedController.refreshToken(req, res);
});

authRouter.get('/me', ensureAuthenticated, (req, res) => {
  /*
    #swagger.tags = ['Autenticação']
    #swagger.summary = 'Perfil do treinador autenticado'
    #swagger.security = [{ "bearerAuth": [] }]
    #swagger.responses[200] = { description: 'Treinador logado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Trainer' } } } }
    #swagger.responses[401] = { description: 'Token ausente, inválido, expirado ou revogado.' }
    #swagger.responses[429] = { description: 'Limite de requisições excedido.' }
  */
  return authAdvancedController.me(req, res);
});

authRouter.post('/logout', ensureAuthenticated, (req, res) => {
  /*
    #swagger.tags = ['Autenticação']
    #swagger.summary = 'Encerra a sessão: revoga o access token e os refresh tokens'
    #swagger.security = [{ "bearerAuth": [] }]
    #swagger.responses[204] = { description: 'Sessão encerrada.' }
    #swagger.responses[401] = { description: 'Token ausente, inválido, expirado ou revogado.' }
    #swagger.responses[429] = { description: 'Limite de requisições excedido.' }
  */
  return authAdvancedController.logout(req, res);
});

export default authRouter;
