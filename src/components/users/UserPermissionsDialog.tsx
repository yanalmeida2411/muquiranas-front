"use client";

import * as React from "react";
import { Lock, RotateCcw, Save, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Hint } from "@/components/ui/tooltip";
import { SearchInput } from "@/components/common/SearchInput";
import { useUpdateUserPermissions } from "@/hooks/useUsers";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils/cn";
import { includesFolded } from "@/lib/utils/text";
import { roleLabel } from "@/lib/utils/labels";
import {
  CAPABILITY_GROUPS,
  SELF_LOCKED_CAPABILITIES,
  effectiveCapabilities,
  roleCan,
  toPermissionDelta,
  type Capability,
  type CapabilityInfo,
} from "@/lib/permissions";
import type { User } from "@/types/user";

interface UserPermissionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
}

/**
 * O que o ADMIN libera ou bloqueia para UMA pessoa.
 *
 * A tela trabalha em "pode / nao pode" por acao, que e como quem administra o
 * bar pensa — "o Joao mexe no estoque?". O que vai para a API e o DELTA em
 * relacao ao cargo (ver lib/permissions.ts): assim o cargo continua sendo a
 * regra, e o ajuste continua sendo excecao — visivel como tal, com a etiqueta
 * "liberado" ou "bloqueado" ao lado da linha.
 *
 * Isto e a metade visivel da regra. A outra metade e o backend, que precisa
 * recusar a chamada com 403 mesmo que alguem descubra o endpoint — esconder o
 * botao nunca foi barreira de seguranca. Ver CONTRACT-DELTA-PERMISSOES.md.
 */
export function UserPermissionsDialog({ open, onOpenChange, user }: UserPermissionsDialogProps) {
  const { user: currentUser } = useAuth();
  const savePermissions = useUpdateUserPermissions();

  const [allowed, setAllowed] = React.useState<ReadonlySet<Capability>>(new Set());
  const [search, setSearch] = React.useState("");

  const isSelf = Boolean(user && currentUser && user.id === currentUser.id);

  React.useEffect(() => {
    if (!open || !user) return;
    setAllowed(effectiveCapabilities(user));
    setSearch("");
  }, [open, user]);

  if (!user) return null;

  const role = user.role;
  const delta = toPermissionDelta(role, allowed);
  const changes = (delta.granted?.length ?? 0) + (delta.revoked?.length ?? 0);

  const term = search.trim();
  const groups = CAPABILITY_GROUPS.map((group) => ({
    ...group,
    capabilities: term
      ? group.capabilities.filter(
          (item) => includesFolded(item.label, term) || includesFolded(item.description, term),
        )
      : group.capabilities,
  })).filter((group) => group.capabilities.length > 0);

  function toggle(capability: Capability, next: boolean) {
    setAllowed((current) => {
      const updated = new Set(current);
      if (next) updated.add(capability);
      else updated.delete(capability);
      return updated;
    });
  }

  async function submit() {
    if (!user) return;
    try {
      await savePermissions.mutateAsync({ user, permissions: delta });
      onOpenChange(false);
    } catch {
      // Toast ja exibido pelo hook.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Permissões de {user.name}</DialogTitle>
          <DialogDescription>
            O cargo <strong className="text-text-primary">{roleLabel(role)}</strong> já define um
            padrão. Aqui você libera ou bloqueia acesso para esta pessoa em específico.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3">
          <Badge variant={changes > 0 ? "accent" : "neutral"}>
            <ShieldCheck />
            {changes === 0
              ? "Segue o padrão do cargo"
              : `${changes} ajuste${changes > 1 ? "s" : ""} em relação ao cargo`}
          </Badge>

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar permissão..."
            className="w-full sm:ml-auto sm:w-64"
          />
        </div>

        <DialogBody className="space-y-5">
          {groups.length === 0 ? (
            <p className="py-6 text-center text-sm text-text-muted">
              Nenhuma permissão corresponde a “{search}”.
            </p>
          ) : (
            groups.map((group) => (
              <section key={group.title} className="space-y-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                    {group.title}
                  </h3>
                  <p className="text-xs text-text-secondary">{group.hint}</p>
                </div>

                <div className="divide-y divide-border/70 rounded border border-border">
                  {group.capabilities.map((item) => (
                    <PermissionRow
                      key={item.capability}
                      item={item}
                      checked={allowed.has(item.capability)}
                      byRole={roleCan(role, item.capability)}
                      // Tirar "gerenciar usuarios" de si mesmo tranca a unica
                      // porta de volta — a correcao passaria a exigir o banco.
                      locked={isSelf && SELF_LOCKED_CAPABILITIES.includes(item.capability)}
                      onChange={(next) => toggle(item.capability, next)}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </DialogBody>

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setAllowed(effectiveCapabilities({ role }))}
            disabled={changes === 0 || savePermissions.isPending}
          >
            <RotateCcw />
            Voltar ao padrão do cargo
          </Button>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={savePermissions.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={savePermissions.isPending}
              onClick={() => void submit()}
            >
              {savePermissions.isPending ? null : <Save />}
              Salvar permissões
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PermissionRow({
  item,
  checked,
  byRole,
  locked,
  onChange,
}: {
  item: CapabilityInfo;
  checked: boolean;
  byRole: boolean;
  locked: boolean;
  onChange: (next: boolean) => void;
}) {
  const id = `cap-${item.capability}`;
  const granted = checked && !byRole;
  const revoked = !checked && byRole;

  const control = (
    <Switch
      id={id}
      checked={checked}
      disabled={locked}
      onCheckedChange={onChange}
      aria-describedby={`${id}-desc`}
    />
  );

  return (
    <div
      className={cn(
        "flex items-start gap-3 px-3 py-2.5 transition-colors",
        granted && "bg-accent-subtle/40",
        revoked && "bg-danger-subtle/40",
      )}
    >
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="flex flex-wrap items-center gap-2 text-sm font-medium text-text-primary"
        >
          {item.label}
          {granted ? <Badge variant="accent">liberado</Badge> : null}
          {revoked ? <Badge variant="danger">bloqueado</Badge> : null}
          {locked ? (
            <Badge variant="neutral">
              <Lock />
              você
            </Badge>
          ) : null}
        </label>
        <p id={`${id}-desc`} className="text-xs text-text-secondary">
          {item.description}
        </p>
      </div>

      {locked ? (
        <Hint label="Você não pode remover de si mesmo o acesso a esta tela.">
          <span className="mt-0.5 shrink-0">{control}</span>
        </Hint>
      ) : (
        <span className="mt-0.5 shrink-0">{control}</span>
      )}
    </div>
  );
}
