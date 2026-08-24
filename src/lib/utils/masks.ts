/** Mascaras e normalizacoes de entrada. A API sempre recebe/devolve so digitos. */

export function onlyDigits(value: string | null | undefined): string {
  return (value ?? "").replace(/\D/g, "");
}

/** 123.456.789-01 */
export function formatCPF(value: string | null | undefined): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (!digits) return "";
  return digits
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

/** 123.***.**9-01 — para listagens, evita expor o documento inteiro. */
export function maskCPF(value: string | null | undefined): string {
  const digits = onlyDigits(value);
  if (digits.length !== 11) return formatCPF(value) || "—";
  return `${digits.slice(0, 3)}.***.**${digits.slice(8, 9)}-${digits.slice(9)}`;
}

/** Valida os digitos verificadores do CPF. */
export function isValidCPF(value: string | null | undefined): boolean {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  const digit = (slice: number): number => {
    let sum = 0;
    for (let i = 0; i < slice; i++) {
      sum += Number(cpf[i]) * (slice + 1 - i);
    }
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };

  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}

/** 12.345.678/0001-95 — formata tambem o valor parcial, enquanto se digita. */
export function formatCNPJ(value: string | null | undefined): string {
  const digits = onlyDigits(value).slice(0, 14);
  if (!digits) return "";
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  }
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(
    8,
    12,
  )}-${digits.slice(12)}`;
}

/** Valida os digitos verificadores do CNPJ. */
export function isValidCNPJ(value: string | null | undefined): boolean {
  const cnpj = onlyDigits(value);
  if (cnpj.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(cnpj)) return false;

  const digit = (length: number): number => {
    let sum = 0;
    let weight = length - 7;
    for (let i = 0; i < length; i++) {
      sum += Number(cnpj[i]) * weight;
      weight -= 1;
      if (weight < 2) weight = 9;
    }
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };

  return digit(12) === Number(cnpj[12]) && digit(13) === Number(cnpj[13]);
}

/**
 * Documento de fornecedor: pode ser CNPJ (empresa) ou CPF (o vendedor autonomo
 * que entrega gelo). A mascara segue a quantidade de digitos em vez de exigir
 * que o operador declare o tipo antes de digitar.
 */
export function formatDocument(value: string | null | undefined): string {
  const digits = onlyDigits(value);
  return digits.length > 11 ? formatCNPJ(digits) : formatCPF(digits);
}

/** true para CPF ou CNPJ validos. Vazio nao e invalido — o campo e opcional. */
export function isValidDocument(value: string | null | undefined): boolean {
  const digits = onlyDigits(value);
  if (!digits) return true;
  return digits.length > 11 ? isValidCNPJ(digits) : isValidCPF(digits);
}

/** (11) 98765-4321 ou (11) 3456-7890 */
export function formatPhone(value: string | null | undefined): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (!digits) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/** Exibicao segura: devolve "—" quando vazio. */
export function displayOrDash(value: string | null | undefined): string {
  return value && value.trim() ? value : "—";
}

/** Nº 1234 — numero de venda/comanda com padding legivel. */
export function formatSaleNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `#${String(value).padStart(4, "0")}`;
}

/** Iniciais para avatar: "Yan Almeida" -> "YA" */
export function initials(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
