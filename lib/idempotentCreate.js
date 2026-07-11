// Um retry de POST após a resposta se perder (ex.: conexão cai bem depois do
// servidor já ter processado a criação) não deve gerar um registro duplicado.
// O cliente offline (lib/offline/sync.js) sempre envia o id temporário que
// gerou como clientGeneratedId. Em vez de checar-e-depois-criar (duas idas
// ao banco, e uma janela onde duas sincronizações concorrentes — ex.: os
// eventos "online" e "visibilitychange" disparando quase juntos — passariam
// as duas pela checagem antes de qualquer create() concluir), tenta criar
// direto; se um retry concorrente já criou o registro, o índice único
// (@@unique([userId, clientGeneratedId])) faz o create() falhar, e aí sim
// busca e devolve o registro já existente.
export async function createIdempotent(model, { userId, clientGeneratedId, data }) {
  if (!clientGeneratedId) {
    return { item: await model.create({ data }), created: true };
  }

  try {
    const item = await model.create({ data: { ...data, clientGeneratedId } });
    return { item, created: true };
  } catch (error) {
    const existing = await model.findUnique({
      where: { userId_clientGeneratedId: { userId, clientGeneratedId } },
    });
    if (existing) return { item: existing, created: false };
    throw error;
  }
}
