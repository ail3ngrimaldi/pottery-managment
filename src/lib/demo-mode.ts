/** Demo pública: se entra con un toque, sin contraseña, y los datos se reinician cada día. */
export const isPublicDemo = () => process.env.DEMO_PUBLIC === "1";

export const DEMO_BLOCKED = "En la demo pública esto está desactivado.";

export const DEMO_PASSWORD = "demo1234";
export const DEMO_PHONES = { admin: "5491111111111", alumna: "5491122222222", familia: "5491133333333" } as const;
