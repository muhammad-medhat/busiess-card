export const BASE_PATH = import.meta.env.BASE_URL;

export const ROUTES = {
  home: BASE_PATH,
  admin: `${BASE_PATH}admin`,
  dashboard: `${BASE_PATH}admin/dashboard`,
};
