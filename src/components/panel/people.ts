/** Por qué se puede filtrar a las personas, con los nombres que se muestran. */
export const PEOPLE_FIELDS = {
  platform: { label: 'Teléfono', all: 'Todos', options: { ios: 'iPhone', android: 'Android' } },
  gender: { label: 'Género', all: 'Todos', options: { female: 'Femenino', male: 'Masculino', 'prefer-not-to-say': 'Prefiere no decirlo' } },
  ageBucket: { label: 'Edad', all: 'Todas', options: { '<18': 'Menos de 18', '18-24': '18 a 24', '25-34': '25 a 34', '35-44': '35 a 44', '45-54': '45 a 54', '55+': '55 o más' } },
  provider: { label: 'Cómo se registró', all: 'De cualquier forma', options: { credentials: 'Email y contraseña', google: 'Google', apple: 'Apple' } },
} satisfies Record<string, { label: string; all: string; options: Record<string, string> }>;
export type PeopleField = keyof typeof PEOPLE_FIELDS;

export const optionText = (field: PeopleField, value: string) => (PEOPLE_FIELDS[field].options as Record<string, string>)[value] ?? value;
