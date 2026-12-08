import { Injectable } from '@nestjs/common';
import { CanalNotificacion } from '@prisma/client';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
import { Notificador } from '../interfaces/notificador.interface.js';

interface ConfigVisualAviso {
  badge: string;
  colorPrincipal: string;
  colorFondoBadge: string;
  colorTextoBadge: string;
  subjectPrefix: string;
}

@Injectable()
export class EmailNotificador implements Notificador {
  readonly canal = CanalNotificacion.EMAIL;
  private transporter: Transporter | null = null;

  private getTransporter(): { transporter: Transporter; user: string } {
    const user = process.env.MAIL_USER?.trim();
    const pass = process.env.MAIL_APP_PASSWORD?.trim();

    if (!user || !pass) {
      throw new Error('Canal no configurado');
    }

    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass },
      });
    }

    return { transporter: this.transporter, user };
  }

  private detectarSeveridad(mensaje: string): ConfigVisualAviso {
    const texto = mensaje.toLowerCase();

    if (mensaje.includes('🔴') || texto.includes('vencida') || texto.includes('vencido')) {
      return {
        badge: 'URGENTE · VENCIDO',
        colorPrincipal: '#DC2626',
        colorFondoBadge: '#FEE2E2',
        colorTextoBadge: '#991B1B',
        subjectPrefix: '🔴 Urgente',
      };
    }

    if (mensaje.includes('⚠️') || texto.includes('vence') || texto.includes('próximo')) {
      return {
        badge: 'PREVENTIVO · PRÓXIMO A VENCER',
        colorPrincipal: '#D97706',
        colorFondoBadge: '#FEF3C7',
        colorTextoBadge: '#92400E',
        subjectPrefix: '⚠️ Aviso preventivo',
      };
    }

    return {
      badge: 'NOTIFICACIÓN DEL SISTEMA',
      colorPrincipal: '#2563EB',
      colorFondoBadge: '#DBEAFE',
      colorTextoBadge: '#1E40AF',
      subjectPrefix: 'SGM',
    };
  }

  private escaparHtml(texto: string): string {
    return texto
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private construirHtml(mensaje: string, config: ConfigVisualAviso): string {
    const mensajeSeguro = this.escaparHtml(mensaje).replace(/\n/g, '<br />');
    const frontendUrl = process.env.FRONTEND_URL?.split(',')[0]?.trim();

    const botonHtml = frontendUrl
      ? `
        <tr>
          <td style="padding: 8px 32px 28px 32px;">
            <a href="${frontendUrl}" target="_blank" style="display: inline-block; background-color: #0F172A; color: #FFFFFF; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 22px; border-radius: 8px;">
              Ver en el sistema →
            </a>
          </td>
        </tr>`
      : '';

    return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #F1F5F9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #FFFFFF; border-radius: 12px; overflow: hidden; border: 1px solid #E2E8F0; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);">
          
          <!-- Barra superior de severidad -->
          <tr>
            <td style="height: 6px; background-color: ${config.colorPrincipal}; font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>

          <!-- Cabecera -->
          <tr>
            <td style="padding: 24px 32px 16px 32px; border-bottom: 1px solid #F1F5F9;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size: 16px; font-weight: 700; color: #0F172A; letter-spacing: -0.01em;">
                    SGM <span style="color: #64748B; font-weight: 400;">· Gestión de Maquinaria</span>
                  </td>
                  <td align="right">
                    <span style="display: inline-block; background-color: ${config.colorFondoBadge}; color: ${config.colorTextoBadge}; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; letter-spacing: 0.03em;">
                      ${config.badge}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Cuerpo principal -->
          <tr>
            <td style="padding: 28px 32px 24px 32px;">
              <p style="margin: 0 0 12px 0; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #64748B;">
                Detalle del aviso
              </p>
              <div style="background-color: #F8FAFC; border-left: 4px solid ${config.colorPrincipal}; border-radius: 6px; padding: 16px 18px; font-size: 15px; line-height: 1.6; color: #1E293B;">
                ${mensajeSeguro}
              </div>
            </td>
          </tr>

          <!-- Botón opcional si existe FRONTEND_URL -->
          ${botonHtml}

          <!-- Pie de página -->
          <tr>
            <td style="background-color: #F8FAFC; padding: 16px 32px; border-top: 1px solid #E2E8F0; font-size: 12px; line-height: 1.5; color: #64748B;">
              Este es un aviso automático generado por <strong>SGM Avisos</strong>. Por favor, no respondas a este correo.
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  async enviar(destino: string, mensaje: string): Promise<void> {
    const { transporter, user } = this.getTransporter();
    const fromName = process.env.MAIL_FROM_NAME?.trim() || 'SGM Avisos';
    const configVisual = this.detectarSeveridad(mensaje);
    const html = this.construirHtml(mensaje, configVisual);

    await transporter.sendMail({
      from: `"${fromName}" <${user}>`,
      to: destino,
      subject: `${configVisual.subjectPrefix} · Aviso de mantenimiento`,
      text: mensaje,
      html,
    });
  }
}