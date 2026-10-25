/** Link, correo o algo con forma de teléfono: datos de contacto que no deben viajar en textos que escribe la IA. */
const CONTACT_DATA = /https?:\/\/|www\.|@|\+?\d[\d\s().-]{7,}\d/i;

export const hasContactData = (text: string): boolean => CONTACT_DATA.test(text);
