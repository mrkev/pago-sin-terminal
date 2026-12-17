export type Responsable = {
  /** Person or company responsible for the data, as the law asks. */
  nombre: string;
  domicilio: string;
  correo: string;
};

/**
 * Who answers for the site, as the privacy notice and terms name them.
 *
 * Until it's filled in, /privacidad and /terminos show placeholders in
 * development, return 404 in production, and nothing links to them.
 */
export const RESPONSABLE = null as Responsable | null;

/** Shown in development until RESPONSABLE is filled in. */
export const RESPONSABLE_PLACEHOLDER: Responsable = {
  nombre: "[NOMBRE DEL RESPONSABLE]",
  domicilio: "[DOMICILIO]",
  correo: "[CORREO DE CONTACTO]",
};

/** Whether the legal pages are live, so the site can link to them. */
export const LEGAL_PUBLISHED = RESPONSABLE !== null;

/** When the privacy notice and terms last changed. */
export const LEGAL_UPDATED = "17 de diciembre de 2026";

export const PRIVACY_PATH = "/privacidad";
export const TERMS_PATH = "/terminos";
