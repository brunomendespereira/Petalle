// Um retry de POST após a resposta se perder (ex.: conexão cai bem depois do
// servidor já ter processado a criação) não deve gerar um registro duplicado.
// O cliente offline (lib/offline/sync.js) sempre envia o id temporário que
// gerou como clientGeneratedId; se já existe um registro do mesmo usuário
// com esse valor, devolve o registro existente em vez de criar outro.
export async function findExistingByClientGeneratedId(model, userId, clientGeneratedId) {
  if (!clientGeneratedId) return null;
  return model.findUnique({ where: { userId_clientGeneratedId: { userId, clientGeneratedId } } });
}
