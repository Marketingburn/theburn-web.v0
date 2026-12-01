import { NextResponse } from 'next/server';
import { Resend } from 'resend';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

// Sends an email via Brevo when its key is present (production), otherwise
// falls back to Resend (available in preview). Throws only if neither works.
async function deliverEmail(to: string, subject: string, html: string, fromName = 'The Burn') {
  const brevoKey = process.env.BREVO_API_KEY;
  if (brevoKey) {
    return sendEmail(brevoKey, to, subject, html, fromName);
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    const resend = new Resend(resendKey);
    // theburn.cl is verified in Brevo (production) but may not be verified in
    // the Resend account used for previews, so use Resend's shared sender.
    const { error } = await resend.emails.send({
      from: `${fromName} <onboarding@resend.dev>`,
      to: [to],
      subject,
      html,
    });
    if (error) throw new Error(JSON.stringify(error));
    return { success: true };
  }

  throw new Error('No email transport configured (missing BREVO_API_KEY and RESEND_API_KEY)');
}

// Confirmation to the lead is best-effort: if the transport rejects the
// recipient (e.g. unverified sender domain on Resend), we still keep the
// submission successful because the team notification already went out.
async function deliverConfirmation(to: string, subject: string, html: string, fromName = 'The Burn') {
  try {
    await deliverEmail(to, subject, html, fromName);
  } catch (error) {
    console.error('No se pudo enviar el correo de confirmación al lead:', error);
  }
}

async function addContactToBrevo(
  apiKey: string,
  email: string,
  nombre: string,
  empresa: string,
  quizResult: string,
  quizScore: number
) {
  try {
    await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        email,
        attributes: {
          FIRSTNAME: nombre,
          COMPANY: empresa,
          QUIZ_RESULT: quizResult,
          QUIZ_SCORE: quizScore,
        },
        listIds: [3],
        updateEnabled: true,
      }),
    });
  } catch (error) {
    console.error('Error añadiendo contacto a Brevo:', error);
  }
}

async function sendEmail(
  apiKey: string,
  to: string,
  subject: string,
  html: string,
  fromName: string = 'The Burn'
) {
  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: fromName, email: 'noreply@theburn.cl' },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(JSON.stringify(error));
  }

  return response.json();
}

// Escapa texto del usuario antes de insertarlo en el HTML del correo.
function esc(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

type Touch = Record<string, string | undefined>;

// Resume un toque (primera o última visita) en una línea legible.
function describeTouch(t?: Touch): string {
  if (!t || typeof t !== 'object') return 'Sin datos';
  const canal = t.gclid
    ? 'Google Ads'
    : t.fbclid
      ? 'Meta Ads'
      : t.utm_source
        ? [t.utm_source, t.utm_medium].filter(Boolean).join(' / ')
        : t.referrer
          ? `Referencia: ${t.referrer}`
          : 'Directo';
  const extra = [t.utm_campaign && `campaña ${t.utm_campaign}`, t.utm_term && `término "${t.utm_term}"`, t.landing && `entró por ${t.landing}`]
    .filter(Boolean)
    .join(' · ');
  return esc(extra ? `${canal} — ${extra}` : canal);
}

export async function POST(request: Request) {
  try {
    const BREVO_API_KEY = process.env.BREVO_API_KEY;

    if (!BREVO_API_KEY && !process.env.RESEND_API_KEY) {
      console.error('No email transport configured (BREVO_API_KEY / RESEND_API_KEY)');
      return NextResponse.json(
        { error: 'Configuración de email no disponible' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const {
      nombre,
      email,
      whatsapp,
      telefono,
      empresa,
      web,
      comentarios,
      necesidad,
      quizResult,
      quizScore,
      origen,
      pagina,
    } = body;

    const telefonoFinal = telefono || whatsapp || 'No indicado';
    const empresaFinal = empresa || 'No indicado';

    // For backward compatibility, treat form submissions as non-quiz leads
    const isQuizLead = !!quizResult;

    const resultLabel: Record<string, string> = {
      critical: '🔴 PUNTOS CIEGOS CRÍTICOS',
      intermediate: '🟡 BASES SÓLIDAS, SISTEMA INCOMPLETO',
      ready: '🟢 LISTO PARA ESCALAR',
    };

    const resultText = resultLabel[quizResult] || '';

    if (isQuizLead && BREVO_API_KEY) {
      await addContactToBrevo(
        BREVO_API_KEY,
        email,
        nombre,
        empresaFinal,
        quizResult,
        quizScore
      );
    }

    await deliverEmail(
      'marketing@theburn.cl',
      isQuizLead
        ? `🎯 Nuevo lead Diagnóstico Exprés — ${resultText} — ${nombre}`
        : `Nuevo contacto desde theburn.cl — ${necesidad || 'Sin especificar'}`,
      `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #F5F1EA; padding: 32px; border-radius: 16px;">
        <div style="background: #0A0A0A; padding: 24px; border-radius: 12px; margin-bottom: 16px;">
          <p style="color: #FF4500; font-size: 12px; letter-spacing: 2px; margin: 0 0 8px 0;">■ ${isQuizLead ? 'DIAGNÓSTICO EXPRÉS · THEBURN.CL' : 'NUEVO CONTACTO · THEBURN.CL'}</p>
          <h1 style="color: #FFFFFF; font-size: 24px; margin: 0;">${isQuizLead ? 'Nuevo lead desde el quiz' : 'Nuevo lead desde el sitio web'}</h1>
        </div>
        ${isQuizLead ? `<div style="background: #0A0A0A; border-left: 4px solid #FF4500; padding: 20px 24px; border-radius: 8px; margin-bottom: 16px;">
          <p style="color: #FF4500; font-size: 11px; letter-spacing: 2px; margin: 0 0 8px 0;">■ RESULTADO DEL QUIZ</p>
          <p style="color: #FFFFFF; font-size: 20px; font-weight: 700; margin: 0 0 4px 0;">${resultText}</p>
          <p style="color: #938B82; font-size: 14px; margin: 0;">Score: ${quizScore}/24 puntos</p>
        </div>` : ''}
        <div style="background: #FFFFFF; padding: 24px; border-radius: 12px; margin-bottom: 16px;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 1px solid #F5F1EA;">
              <td style="padding: 12px 0; color: #938B82; font-size: 12px; letter-spacing: 1px; width: 40%;">NOMBRE</td>
              <td style="padding: 12px 0; color: #0A0A0A; font-weight: 600;">${nombre || 'No indicado'}</td>
            </tr>
            <tr style="border-bottom: 1px solid #F5F1EA;">
              <td style="padding: 12px 0; color: #938B82; font-size: 12px; letter-spacing: 1px;">EMAIL</td>
              <td style="padding: 12px 0; color: #FF4500; font-weight: 600;">${email}</td>
            </tr>
            <tr style="border-bottom: 1px solid #F5F1EA;">
              <td style="padding: 12px 0; color: #938B82; font-size: 12px; letter-spacing: 1px;">TELÉFONO</td>
              <td style="padding: 12px 0; color: #0A0A0A;">${telefonoFinal}</td>
            </tr>
            <tr style="border-bottom: 1px solid #F5F1EA;">
              <td style="padding: 12px 0; color: #938B82; font-size: 12px; letter-spacing: 1px;">ORIGEN</td>
              <td style="padding: 12px 0; color: #0A0A0A;">${describeTouch(origen?.ultimo)}${origen?.primero && describeTouch(origen.primero) !== describeTouch(origen.ultimo) ? `<br><span style="color: #938B82; font-size: 13px;">Primera visita: ${describeTouch(origen.primero)}</span>` : ''}</td>
            </tr>
            <tr style="border-bottom: 1px solid #F5F1EA;">
              <td style="padding: 12px 0; color: #938B82; font-size: 12px; letter-spacing: 1px;">FORMULARIO EN</td>
              <td style="padding: 12px 0; color: #0A0A0A;">${esc(pagina) || 'No indicado'}</td>
            </tr>
            <tr style="border-bottom: 1px solid #F5F1EA;">
              <td style="padding: 12px 0; color: #938B82; font-size: 12px; letter-spacing: 1px;">WEB</td>
              <td style="padding: 12px 0; color: #0A0A0A;">${web || 'No indicado'}</td>
            </tr>
            ${!isQuizLead ? `<tr style="border-bottom: 1px solid #F5F1EA;">
              <td style="padding: 12px 0; color: #938B82; font-size: 12px; letter-spacing: 1px;">NECESIDAD</td>
              <td style="padding: 12px 0; color: #0A0A0A;">${necesidad || 'No indicado'}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; color: #938B82; font-size: 12px; letter-spacing: 1px;">COMENTARIOS</td>
              <td style="padding: 12px 0; color: #0A0A0A;">${comentarios || 'Sin comentarios adicionales'}</td>
            </tr>` : ''}
          </table>
        </div>
        <div style="background: #FF4500; padding: 16px 24px; border-radius: 100px; text-align: center;">
          <a href="mailto:${email}" style="color: #0A0A0A; font-weight: 700; text-decoration: none; font-size: 14px;">Responder a ${nombre} →</a>
        </div>
        <p style="color: #938B82; font-size: 11px; text-align: center; margin-top: 24px; letter-spacing: 1px;">THEBURN.CL · SANTIAGO, CHILE</p>
      </div>`,
      'The Burn Web'
    );

    await deliverConfirmation(
      email,
      isQuizLead
        ? 'Tu Diagnóstico Exprés está listo — The Burn'
        : 'Recibimos tu mensaje — The Burn',
      `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #F5F1EA; padding: 32px; border-radius: 16px;">
        <div style="background: #0A0A0A; padding: 24px; border-radius: 12px; margin-bottom: 16px;">
          <p style="color: #FF4500; font-size: 12px; letter-spacing: 2px; margin: 0 0 8px 0;">■ THE BURN · CONSULTORÍA COMERCIAL & MARKETING</p>
          <h1 style="color: #FFFFFF; font-size: 28px; margin: 0; line-height: 1.1;">${isQuizLead ? 'TU DIAGNÓSTICO EXPRÉS.' : 'RECIBIMOS TU MENSAJE.'}</h1>
        </div>
        ${isQuizLead ? `<div style="background: #0A0A0A; border-left: 4px solid #FF4500; padding: 20px 24px; border-radius: 8px; margin-bottom: 16px;">
          <p style="color: #FF4500; font-size: 11px; letter-spacing: 2px; margin: 0 0 8px 0;">■ TU RESULTADO</p>
          <p style="color: #FFFFFF; font-size: 20px; font-weight: 700; margin: 0 0 4px 0;">${resultText}</p>
          <p style="color: #938B82; font-size: 14px; margin: 0;">Score: ${quizScore}/24 puntos</p>
        </div>` : ''}
        <div style="background: #FFFFFF; padding: 24px; border-radius: 12px; margin-bottom: 16px;">
          <p style="color: #0A0A0A; font-size: 16px; line-height: 1.6; margin: 0 0 16px 0;">Hola <strong>${nombre}</strong>,</p>
          ${isQuizLead ? `<p style="color: #0A0A0A; font-size: 16px; line-height: 1.6; margin: 0 0 16px 0;">Completaste el Diagnóstico Exprés de The Burn. En las próximas horas te enviamos el análisis completo y el roadmap personalizado para <strong>${empresa}</strong>.</p>
          <p style="color: #938B82; font-size: 14px; line-height: 1.6; margin: 0;">Si tienes urgencia escríbenos por WhatsApp al +56 9 3650 4772.</p>`
          : `<p style="color: #0A0A0A; font-size: 16px; line-height: 1.6; margin: 0 0 16px 0;">Recibimos tu solicitud de <strong>${empresa}</strong>. Te contactamos en menos de 24 horas hábiles.</p>
          <p style="color: #938B82; font-size: 14px; line-height: 1.6; margin: 0;">Si tienes urgencia escríbenos por WhatsApp al +56 9 3650 4772.</p>`}
        </div>
        ${isQuizLead ? `<div style="background: #FF4500; padding: 16px 24px; border-radius: 100px; text-align: center; margin-bottom: 16px;">
          <a href="https://theburn.cl/diagnostico" style="color: #0A0A0A; font-weight: 700; text-decoration: none; font-size: 14px;">Agendar diagnóstico comercial completo →</a>
        </div>` : ''}
        <div style="background: #0A0A0A; padding: 20px 24px; border-radius: 12px; margin-bottom: 16px;">
          <p style="color: #938B82; font-size: 11px; letter-spacing: 2px; margin: 0 0 4px 0;">MENOS BLA, MÁS MARKETING.</p>
          <p style="color: #FFFFFF; font-size: 14px; margin: 0;">The Burn<br><span style="color: #938B82;">theburn.cl</span></p>
        </div>
        <p style="color: #938B82; font-size: 11px; text-align: center; margin: 0; letter-spacing: 1px;">© 2026 THE BURN SpA · SANTIAGO, CHILE</p>
      </div>`,
      'The Burn'
    );

    if (!isQuizLead && email && BREVO_API_KEY) {
      await fetch('https://api.brevo.com/v3/contacts', {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'api-key': BREVO_API_KEY,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          email,
          attributes: { FIRSTNAME: nombre, COMPANY: empresaFinal },
          listIds: [6],
          updateEnabled: true,
        }),
      });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Brevo error:', error);
    return NextResponse.json(
      { error: 'Error al enviar el mensaje' },
      { status: 500 }
    );
  }
}
