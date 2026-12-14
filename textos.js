// TEXTOS LEGALES del sitio (HTML). Editá el texto entre las comillas invertidas ` `.
// {evento}, {lugar}, {fecha}, {premio} y los datos del cupón se completan solos con la configuración del Apps Script.
// Mientras quede alguna marca [COMPLETAR], la página de bases muestra "BORRADOR".
window.TEXTOS = {
  bases: `
<h1>Bases y condiciones</h1>
<p><strong>Cupón y sorteo de Buemes Viajes · {evento} · {lugar} · {fecha}</strong></p>

<h2>1. Organizador</h2>
<p>[COMPLETAR: razón social, RUT y domicilio de Buemes Viajes].</p>

<h2>2. Participantes</h2>
<p>Pueden participar personas mayores de 18 años [COMPLETAR: confirmar edad mínima y exclusiones, por ejemplo personal de Buemes y familiares].
Se admite un solo registro por cédula de identidad.</p>

<h2>3. Cómo participar</h2>
<p>La persona escanea el QR del stand de Buemes Viajes, completa el formulario con su nombre, apellido, cédula, celular y mail, y acepta estas bases
y el aviso de privacidad. Ese único registro le da un cupón de descuento y la inscribe automáticamente en el sorteo.</p>

<h2>4. Cupón de descuento</h2>
<p>{moneda} {monto} de descuento en {producto}, con una compra mínima de {moneda} {minimo}. No acumulable con otras promociones.
Vigencia: desde el {desde} hasta el {hasta} (hora de Uruguay). Se canjea {donde}. Es personal, de un solo uso, uno por persona (por cédula),
y no se puede cambiar por dinero.</p>

<h2>5. Premio del sorteo</h2>
<p>{premio}. [COMPLETAR: qué incluye y qué no, fechas en que puede usarse, si es transferible].</p>

<h2>6. Fecha y forma del sorteo</h2>
<p>[COMPLETAR: fecha, hora y lugar del sorteo; ante quién se realiza]. El sistema elige al azar un ganador y suplentes entre todos los registros,
con un generador de números aleatorios seguro, y deja el resultado registrado con fecha y hora.</p>

<h2>7. Comunicación y entrega del premio</h2>
<p>[COMPLETAR: cómo se contacta a la persona ganadora y plazo para reclamar el premio]. Para recibir el premio, la persona ganadora debe presentar
su cédula de identidad, que tiene que coincidir con la registrada. Si no se la puede contactar o no reclama el premio en el plazo, pasa al primer suplente, y así sucesivamente.</p>

<h2>8. Datos personales</h2>
<p>Los datos se tratan según el <a href="#privacidad">aviso de privacidad</a> y la Ley N.º 18.331 de Protección de Datos Personales.</p>

<h2>9. Otras condiciones</h2>
<p>[COMPLETAR: modificaciones, jurisdicción, consultas].</p>
`,
  privacidad: `
<h1>Aviso de privacidad</h1>
<p><strong>Responsable:</strong> [COMPLETAR: razón social de Buemes Viajes, domicilio y correo de contacto].</p>

<h2>Qué datos pedimos y para qué</h2>
<ul>
  <li><strong>Nombre, apellido, celular y mail:</strong> para emitir tu cupón, controlar su canje y contactarte si ganás el sorteo.</li>
  <li><strong>Cédula de identidad:</strong> sólo para que haya un cupón y una participación por persona, y para verificar la identidad de quien gane.
  No la mostramos completa en pantallas ni listados. {cedulaTexto}</li>
  <li>Si elegís enviarte el cupón por WhatsApp o por mail, el mensaje lo mandás vos desde tu propia aplicación: el sitio no envía mensajes.</li>
</ul>

<h2>Quién accede</h2>
<p>Sólo el personal autorizado de Buemes Viajes, con usuario y contraseña. Los datos se guardan en una planilla privada de Google de Buemes Viajes,
que no es pública.</p>

<h2>Cuánto tiempo los guardamos</h2>
<p>[COMPLETAR: plazo, por ejemplo hasta 90 días después del vencimiento del cupón y la entrega del premio].</p>

<h2>Tus derechos</h2>
<p>Podés pedir acceso, rectificación, actualización o supresión de tus datos, según la Ley N.º 18.331, escribiendo a [COMPLETAR: correo].</p>
`
};
