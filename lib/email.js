import { Resend } from 'resend';

let client;

function getClient() {
  if (!client) {
    client = new Resend(process.env.RESEND_API_KEY);
  }
  return client;
}

export async function sendPasswordResetEmail({ to, resetUrl }) {
  return getClient().emails.send({
    from: process.env.EMAIL_FROM,
    to,
    subject: 'Redefinir senha — Petalle',
    html: `
      <p>Recebemos um pedido para redefinir a senha da sua conta Petalle.</p>
      <p><a href="${resetUrl}">Clique aqui para definir uma nova senha</a>. O link expira em 1 hora.</p>
      <p>Se você não pediu isso, pode ignorar este e-mail.</p>
    `,
  });
}
