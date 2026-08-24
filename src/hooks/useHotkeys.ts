"use client";

import { useEffect, useRef } from "react";

/**
 * Atalhos de teclado do PDV.
 *
 * Implementado na mao de proposito: as teclas de funcao do PDV (F2, F10, F12)
 * colidem com atalhos do navegador e precisam de preventDefault confiavel,
 * coisa que as libs genericas de hotkey nao garantem de forma consistente.
 */

type Handler = (event: KeyboardEvent) => void;

export interface HotkeyOptions {
  /** Dispara mesmo com o foco dentro de input/textarea. Padrao: true para teclas de funcao. */
  enableOnFormTags?: boolean;
  enabled?: boolean;
  preventDefault?: boolean;
}

const FORM_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

function isFunctionKey(key: string): boolean {
  return /^F\d{1,2}$/.test(key);
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return FORM_TAGS.has(target.tagName) || target.isContentEditable;
}

/**
 * @param key Nome da tecla como vem de KeyboardEvent.key ("F2", "Escape", "Enter").
 */
export function useHotkey(key: string, handler: Handler, options: HotkeyOptions = {}): void {
  const {
    enabled = true,
    preventDefault = true,
    // Teclas de funcao devem funcionar mesmo com o cursor no campo de busca —
    // e exatamente onde o operador do PDV fica o tempo todo.
    enableOnFormTags = isFunctionKey(key),
  } = options;

  // Ref evita reassinar o listener a cada render do componente.
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!enabled) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== key) return;
      if (!enableOnFormTags && isTypingTarget(event.target)) return;
      if (preventDefault) event.preventDefault();
      handlerRef.current(event);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [key, enabled, preventDefault, enableOnFormTags]);
}

/** Registra varios atalhos de uma vez: { F2: fn, F12: fn }. */
export function useHotkeys(map: Record<string, Handler>, options: HotkeyOptions = {}): void {
  const { enabled = true, preventDefault = true } = options;

  const mapRef = useRef(map);
  mapRef.current = map;

  useEffect(() => {
    if (!enabled) return;

    function onKeyDown(event: KeyboardEvent) {
      const handler = mapRef.current[event.key];
      if (!handler) return;

      const allowInForm = options.enableOnFormTags ?? isFunctionKey(event.key);
      if (!allowInForm && isTypingTarget(event.target)) return;

      if (preventDefault) event.preventDefault();
      handler(event);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, preventDefault, options.enableOnFormTags]);
}
