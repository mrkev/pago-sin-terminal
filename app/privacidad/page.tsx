import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/legal/legal-page";
import { TERMS_PATH } from "@/lib/legal";

export const metadata: Metadata = { title: "Aviso de privacidad" };

export default function PrivacidadPage() {
  return (
    <LegalPage title="Aviso de privacidad">
      {({ nombre, domicilio, correo }) => (
        <>
          <p>
            {nombre} («CLABE.club» o «nosotros»), con domicilio en {domicilio},
            es responsable del tratamiento de tus datos personales conforme a la
            Ley Federal de Protección de Datos Personales en Posesión de los
            Particulares. Para cualquier asunto sobre tus datos, escríbenos a{" "}
            <strong>{correo}</strong>.
          </p>

          <h2>Qué datos tratamos</h2>
          <h3>Si usas CLABE.club sin cuenta</h3>
          <p>
            Los datos que escribes en el editor (CLABE o número de tarjeta,
            banco, nombre, título y WhatsApp) no se guardan en nuestra base de
            datos. Se quedan en tu dispositivo, donde el editor guarda un
            borrador, y dentro del enlace y del código QR que generas. Cuando
            alguien abre ese enlace, nuestros servidores lo reciben para mostrar
            tu página y sus imágenes, y nuestro proveedor de hospedaje puede
            registrarlo en sus bitácoras técnicas por un tiempo limitado.
          </p>
          <h3>Si creas una cuenta</h3>
          <ul>
            <li>Tu correo electrónico, para que puedas iniciar sesión.</li>
            <li>
              Los datos de tus páginas: enlace corto, título, nombre del
              beneficiario, CLABE o número de tarjeta de débito, banco,
              WhatsApp, usuarios de redes sociales, logo y foto de fondo.
            </li>
          </ul>
          <p>
            No pedimos datos sensibles. Nunca te pedimos la fecha de vencimiento
            ni el código de seguridad de tu tarjeta, ni las contraseñas de tu
            banco.
          </p>
          <h3>Al visitar el sitio</h3>
          <p>
            Contamos visitas para saber qué páginas se usan. Antes de
            registrarlas quitamos de las direcciones los números de cuenta y
            cualquier otro dato que venga en ellas, y no usamos cookies para
            esto. Para cada página guardada llevamos además un conteo diario de
            visitas, que solo ve quien la creó; no registramos quién la visitó.
          </p>
          <h3>Si reportas una página</h3>
          <p>
            Guardamos qué página reportaste, el motivo, lo que nos cuentes y, si
            nos lo das, tu correo o teléfono para preguntarte más detalles. Los
            usamos solo para revisar el reporte.
          </p>

          <h2>Para qué los usamos</h2>
          <p>Usamos tus datos solo para:</p>
          <ul>
            <li>
              Crear, guardar y mostrar tu página de pago, su código QR, sus
              imágenes para sociales y la vista previa que aparece al compartir
              tu enlace.
            </li>
            <li>Mandarte el enlace para iniciar sesión.</li>
            <li>
              Responder tus solicitudes y mantener el servicio seguro, por
              ejemplo, revisar reportes y desactivar páginas usadas para fraudes
              o para hacerse pasar por alguien más.
            </li>
          </ul>
          <p>
            Todas son necesarias para darte el servicio. No usamos tus datos
            para publicidad, no los vendemos y no hacemos perfiles.
          </p>

          <h2>Tu página es pública</h2>
          <p>
            Tu página existe para que otras personas te paguen: cualquiera que
            tenga tu enlace o escanee tu código QR ve los datos que pusiste en
            ella. Publica solo lo que quieras compartir. Pedimos a los
            buscadores no mostrar las páginas de pago, y nadie puede ver una
            lista de ellas.
          </p>

          <h2>Con quién compartimos tus datos</h2>
          <p>
            No transferimos tus datos a terceros para que los usen para sus
            propios fines. Nos apoyamos en proveedores que los tratan solo por
            cuenta nuestra y bajo nuestras instrucciones:
          </p>
          <ul>
            <li>
              Supabase: base de datos, inicio de sesión y almacenamiento de
              imágenes.
            </li>
            <li>Vercel: hospedaje del sitio y estadísticas de visitas.</li>
            <li>
              El servicio de correo con el que enviamos los enlaces para iniciar
              sesión.
            </li>
          </ul>
          <p>
            Sus servidores pueden estar fuera de México. También podemos
            entregar datos cuando una autoridad competente lo requiera conforme
            a la ley.
          </p>

          <h2>Cookies y almacenamiento en tu navegador</h2>
          <ul>
            <li>
              Si tienes cuenta, usamos cookies para mantener tu sesión iniciada.
            </li>
            <li>
              Tu navegador guarda el borrador del editor y si prefieres el tema
              claro u oscuro.
            </li>
          </ul>
          <p>
            No usamos cookies de publicidad ni de rastreo entre sitios. Puedes
            borrar estos datos desde la configuración de tu navegador; si borras
            las cookies, se cierra tu sesión.
          </p>

          <h2>Cuánto tiempo los guardamos</h2>
          <p>
            Mientras tengas tu cuenta. Puedes borrarla cuando quieras desde{" "}
            <Link href="/crear">el editor</Link> («Borrar mi cuenta») o pedirnos
            que lo hagamos: borramos tu cuenta, tus páginas y sus imágenes,
            salvo lo que la ley nos obligue a conservar. Solo conservamos tus
            enlaces cortos, sin ningún dato tuyo, para que nadie más pueda
            usarlos y los QR que imprimiste no lleven a la cuenta de otra
            persona. Los reportes los guardamos el tiempo necesario para
            atenderlos y prevenir fraudes.
          </p>

          <h2>Tus derechos</h2>
          <p>
            Puedes acceder a tus datos, rectificarlos, cancelarlos u oponerte a
            su tratamiento (derechos ARCO), así como revocar tu consentimiento o
            limitar el uso de tus datos. Los datos de tu página los puedes ver,
            cambiar y borrar tú mismo en <Link href="/crear">el editor</Link>.
          </p>
          <p>
            Para todo lo demás, escríbenos a <strong>{correo}</strong> desde el
            correo de tu cuenta e indica tu nombre, el enlace de tu página, qué
            derecho quieres ejercer y, si aplica, sobre qué datos. Si hace
            falta, te pediremos confirmar tu identidad. Te responderemos en un
            plazo máximo de 20 días hábiles y, si procede, lo haremos efectivo
            dentro de los 15 días hábiles siguientes. Si revocas tu
            consentimiento o cancelas tus datos, ya no podremos mostrar tu
            página.
          </p>
          <p>
            Si consideras que tu derecho a la protección de tus datos fue
            vulnerado, puedes acudir a la autoridad competente en la materia.
          </p>

          <h2>Cambios a este aviso</h2>
          <p>
            Si cambiamos este aviso, publicaremos la nueva versión en esta
            página con su fecha. Si el cambio es importante, también te
            avisaremos por correo o en el sitio. Consulta también nuestros{" "}
            <Link href={TERMS_PATH}>términos y condiciones</Link>.
          </p>
        </>
      )}
    </LegalPage>
  );
}
