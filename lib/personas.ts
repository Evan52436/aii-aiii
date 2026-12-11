export type PersonaSummary = {
  id: string;
  name: string;
  display_name: string;
  call_name: string;
  persona: string;
};

export type PersonaDto = PersonaSummary & {
  is_default: boolean;
  created_at: string;
  updated_at: string;
};
