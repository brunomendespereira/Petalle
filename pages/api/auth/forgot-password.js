import db from '@/lib/db';
import { createPasswordResetToken } from '@/lib/passwordReset';
import { sendPasswordResetEmail } from '@/lib/email';
import { checkRateLimit } from '@/lib/rateLimit';

export const FORGOT_PASSWORD_LIMIT = { limit: 5, windowMs: 15 * 60 * 1000 };

const GENERIC_MESSAGE = 'Se esse e-mail existir, enviaremos instruções de recuperação.';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  const { email } = req.body ?? {};

  if (!email) {
    res.status(400).json({ error: 'E-mail é obrigatório' });
    return;
  }

  if (!checkRateLimit(`forgot-password:${email}`, FORGOT_PASSWORD_LIMIT)) {
    res.status(200).json({ message: GENERIC_MESSAGE });
    return;
  }

  const user = await db.user.findUnique({ where: { email } });

  if (user) {
    const { token } = await createPasswordResetToken(user.id);
    const resetUrl = `${process.env.APP_URL}/redefinir-senha?token=${token}`;
    try {
      await sendPasswordResetEmail({ to: email, resetUrl });
    } catch (error) {
      // O token já foi criado — não deixamos uma falha no envio (ex.:
      // RESEND_API_KEY ausente/inválida, instabilidade do provedor)
      // derrubar a resposta com 500. A resposta ao cliente é sempre
      // genérica por design; o operador vê o erro real aqui no log.
      console.error('[forgot-password] falha ao enviar e-mail de recuperação:', error);
    }
  }

  res.status(200).json({ message: GENERIC_MESSAGE });
}
