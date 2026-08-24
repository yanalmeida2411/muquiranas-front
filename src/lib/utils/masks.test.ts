import { describe, expect, it } from "vitest";
import {
  formatCNPJ,
  formatCPF,
  formatDocument,
  formatPhone,
  initials,
  isValidCNPJ,
  isValidCPF,
  isValidDocument,
  maskCPF,
  onlyDigits,
} from "./masks";

describe("onlyDigits", () => {
  it("remove tudo que nao e digito", () => {
    expect(onlyDigits("(11) 98765-4321")).toBe("11987654321");
    expect(onlyDigits(null)).toBe("");
  });
});

describe("formatCPF", () => {
  it("aplica a mascara conforme digita", () => {
    expect(formatCPF("529982247")).toBe("529.982.247");
    expect(formatCPF("52998224725")).toBe("529.982.247-25");
  });

  it("ignora caracteres alem dos 11 digitos", () => {
    expect(formatCPF("529982247259999")).toBe("529.982.247-25");
  });
});

describe("maskCPF", () => {
  it("esconde o miolo do documento nas listagens", () => {
    expect(maskCPF("52998224725")).toBe("529.***.**7-25");
  });

  it("devolve tracinho quando nao ha CPF", () => {
    expect(maskCPF(null)).toBe("—");
  });
});

describe("isValidCPF", () => {
  it("aceita CPF com digitos verificadores corretos", () => {
    expect(isValidCPF("529.982.247-25")).toBe(true);
    expect(isValidCPF("52998224725")).toBe(true);
  });

  it("recusa digito verificador errado", () => {
    expect(isValidCPF("529.982.247-26")).toBe(false);
  });

  it("recusa sequencias repetidas, que passam na conta mas nao existem", () => {
    expect(isValidCPF("111.111.111-11")).toBe(false);
    expect(isValidCPF("00000000000")).toBe(false);
  });

  it("recusa tamanho invalido", () => {
    expect(isValidCPF("123")).toBe(false);
    expect(isValidCPF(null)).toBe(false);
  });
});

describe("formatPhone", () => {
  it("formata celular com nove digitos", () => {
    expect(formatPhone("11987654321")).toBe("(11) 98765-4321");
  });

  it("formata fixo com oito digitos", () => {
    expect(formatPhone("1134567890")).toBe("(11) 3456-7890");
  });

  it("formata parcialmente enquanto digita", () => {
    expect(formatPhone("11")).toBe("(11");
    expect(formatPhone("119")).toBe("(11) 9");
  });
});

describe("initials", () => {
  it("usa primeira e ultima palavra do nome", () => {
    expect(initials("Yan Almeida")).toBe("YA");
    expect(initials("Maria da Silva Costa")).toBe("MC");
  });

  it("cai para duas letras quando ha um nome so", () => {
    expect(initials("Administrador")).toBe("AD");
  });

  it("nao quebra com nome vazio", () => {
    expect(initials("")).toBe("?");
    expect(initials(null)).toBe("?");
  });
});

describe("CNPJ e documento do fornecedor", () => {
  it("formata enquanto se digita, sem esperar o documento completo", () => {
    expect(formatCNPJ("12")).toBe("12");
    expect(formatCNPJ("12345")).toBe("12.345");
    expect(formatCNPJ("12345678")).toBe("12.345.678");
    expect(formatCNPJ("123456780001")).toBe("12.345.678/0001");
    expect(formatCNPJ("12345678000195")).toBe("12.345.678/0001-95");
  });

  it("ignora o que passa de 14 digitos", () => {
    expect(formatCNPJ("123456780001959999")).toBe("12.345.678/0001-95");
  });

  it("valida os digitos verificadores", () => {
    expect(isValidCNPJ("11.222.333/0001-81")).toBe(true);
    expect(isValidCNPJ("11.222.333/0001-82")).toBe(false);
    // Sequencia repetida passa na conta, mas nao e CNPJ.
    expect(isValidCNPJ("11111111111111")).toBe(false);
  });

  it("escolhe a mascara pela quantidade de digitos — fornecedor pode ser pessoa fisica", () => {
    expect(formatDocument("11144477735")).toBe("111.444.777-35");
    expect(formatDocument("11222333000181")).toBe("11.222.333/0001-81");
  });

  it("documento em branco nao e invalido: o campo e opcional", () => {
    expect(isValidDocument("")).toBe(true);
    expect(isValidDocument(null)).toBe(true);
    expect(isValidDocument("11.222.333/0001-81")).toBe(true);
    expect(isValidDocument("123")).toBe(false);
  });
});
