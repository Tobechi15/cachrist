import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  back,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="page-head">
      <div className="page-head-main">
        {back ? (
          <Link href={back.href} className="back-link">
            <Icon name="arrow_back" />
            {back.label}
          </Link>
        ) : null}
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="page-sub">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </div>
  );
}
