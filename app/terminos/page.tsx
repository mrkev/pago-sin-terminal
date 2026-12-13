import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/legal/legal-page";
import { PRIVACY_PATH } from "@/lib/legal";

export const metadata: Metadata = { title: "Términos y condiciones" };

export default function TerminosPage() {
  return (
    <LegalPage title="Términos y condiciones">
      {({ nombre, correo }) => (
        <>
          <p>
            Estos términos regulan el uso de CLABE.club, que opera {nombre}.
            Puedes contactarnos en <strong>{correo}</strong>. Al usar el sitio
            aceptas estos términos; si no estás de acuerdo, no lo uses.
          </p>

          <h2>Qué es CLABE.club</h2>
          <p>
            Una herramienta para crear una página con tus datos bancarios, un
            código QR y un enlace para compartirlos. CLABE.club no es un banco
            ni una institución financiera: no procesa pagos, no recibe ni guarda
            dinero y no interviene en las transferencias. Cada pago va directo
            de la cuenta de quien paga a la tuya, a través de sus bancos.
          </p>

          <h2>Tu responsabilidad</h2>
          <ul>
            <li>
              Que los datos de tu página sean correctos. Revisa tu CLABE o
              número de tarjeta: un error puede mandar un pago a otra cuenta, y
              nosotros no podemos revertirlo.
            </li>
            <li>
              Usar solo cuentas a tu nombre o que tengas autorización para usar.
            </li>
            <li>
              Tener derecho a usar el nombre, el logo y las fotos que subas.
            </li>
            <li>Cuidar el acceso a tu correo, con el que inicias sesión.</li>
            <li>
              Confirmar en tu banco que un pago llegó antes de entregar un
              producto o servicio. Un comprobante enviado por WhatsApp no
              garantiza que la transferencia se hizo.
            </li>
          </ul>

          <h2>Usos prohibidos</h2>
          <ul>
            <li>Hacerte pasar por otra persona, negocio o institución.</li>
            <li>Cobrar por fraudes, estafas o actividades ilegales.</li>
            <li>
              Publicar contenido ilegal, engañoso u ofensivo, o que infrinja
              derechos de otras personas.
            </li>
            <li>
              Intentar dañar o saturar el sitio, o acceder a datos de otras
              personas.
            </li>
          </ul>
          <p>
            Podemos quitar páginas o cancelar cuentas que incumplan estos
            términos, y colaborar con las autoridades cuando la ley lo requiera.
          </p>

          <h2>Si vas a pagar</h2>
          <p>
            Los datos de cada página los escribe la persona que la creó, no
            nosotros. Antes de transferir, verifica que sea quien dice ser.
            CLABE.club no es parte de la operación entre tú y quien te cobra.
          </p>

          <h2>Tu contenido</h2>
          <p>
            Lo que subes sigue siendo tuyo. Nos das permiso de guardarlo,
            adaptarlo (por ejemplo, cambiar su tamaño) y mostrarlo en tu página,
            tu código QR y tus imágenes, solo para darte el servicio.
          </p>

          <h2>Disponibilidad</h2>
          <p>
            Hacemos lo posible para que CLABE.club funcione bien, pero no
            garantizamos que esté siempre disponible o libre de errores. Podemos
            cambiar, suspender o terminar funciones del sitio.
          </p>

          <h2>Responsabilidad</h2>
          <p>
            En la medida en que la ley lo permita, no somos responsables de
            pagos enviados a una cuenta equivocada, de las operaciones entre
            quien cobra y quien paga, ni de daños indirectos derivados del uso
            del sitio.
          </p>

          <h2>Privacidad</h2>
          <p>
            Cómo tratamos tus datos está en nuestro{" "}
            <Link href={PRIVACY_PATH}>aviso de privacidad</Link>.
          </p>

          <h2>Cambios a estos términos</h2>
          <p>
            Si cambiamos estos términos, publicaremos la nueva versión en esta
            página con su fecha. Si el cambio es importante, también te
            avisaremos por correo o en el sitio. Si sigues usando CLABE.club
            después de un cambio, aceptas los nuevos términos.
          </p>

          <h2>Ley aplicable</h2>
          <p>
            Estos términos se rigen por las leyes de los Estados Unidos
            Mexicanos.
          </p>
        </>
      )}
    </LegalPage>
  );
}
