import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { PrintButton } from '@/components/print-button';
import { requireStaff } from '@/lib/auth';
import { resolveBrand } from '@/lib/branding';
import { moneyShort } from '@/lib/format';
import { nameOffered, teamOrderDetail } from '@/lib/services/team-orders';
import { appUrl } from '@/lib/tokens';

export const metadata: Metadata = { title: 'Team order flyer' };

/** A one-page A4 flyer for the notice board: garments, prices, sizes, closing date, the link and a QR code. */
export default async function TeamOrderFlyer({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff();
  const { id } = await params;
  const d = await teamOrderDetail(staff.organisationId, id);
  if (!d) notFound();
  const { team } = d;
  const org = staff.org;
  const b = resolveBrand(org);
  const url = appUrl(`/team/${team.token}`);
  const qr = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } });
  const closes = team.closesOn
    ? new Date(`${team.closesOn}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    : null;
  const vars = { '--flyer-accent': b.accent, '--flyer-head': b.headerBg, '--flyer-head-text': b.headerText } as CSSProperties;
  return (
    <div className="flyer-page" style={vars}>
      <div className="flyer-actions">
        <Link href={`/orders/team/${team.id}`} className="btn">
          ← Back to the team order
        </Link>
        <PrintButton label="⎙ Print / save as PDF" />
      </div>
      {b.fontsHref ? <link rel="stylesheet" href={b.fontsHref} precedence="default" /> : null}
      <article className="flyer">
        <header className="flyer-head" style={{ fontFamily: b.headingFont }}>
          {b.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.logoUrl} alt={org.storeName} />
          ) : (
            <span>{org.storeName.toUpperCase()}</span>
          )}
        </header>
        <div className="flyer-bar" />
        <div className="flyer-body">
          {team.teamName ? <div className="flyer-eyebrow">{team.teamName}</div> : null}
          <h1 style={{ fontFamily: b.headingFont }}>{team.title}</h1>
          {team.description ? <p className="flyer-desc">{team.description}</p> : null}

          <div className={`flyer-items n${team.items.length}`}>
            {team.items.map((i) => (
              <div className="flyer-item" key={i.id}>
                <div className="flyer-img">
                  {i.imageKey ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/team/${team.token}/image/${i.id}`} alt={i.product} />
                  ) : null}
                </div>
                <h2>{i.product}</h2>
                {i.colour ? <div className="flyer-colour">{i.colour}</div> : null}
                <div className="flyer-price">{moneyShort(i.pricePence)}</div>
                {i.sizes.length ? <div className="flyer-sizes">Sizes {i.sizes.join(' · ')}</div> : null}
              </div>
            ))}
          </div>

          {nameOffered(team) ? (
            <p className="flyer-name">
              Add your name{team.namePlacement ? ` (${team.namePlacement.toLowerCase()})` : ''}
              {team.namePricePence ? ` for ${moneyShort(team.namePricePence)} per garment` : ''}.
            </p>
          ) : null}

          <div className="flyer-order">
            <div className="flyer-qr" dangerouslySetInnerHTML={{ __html: qr }} />
            <div>
              <h3>How to order</h3>
              <ol>
                <li>Scan the code with your phone camera, or type in the link below.</li>
                <li>Choose a size for each item you’d like{nameOffered(team) ? ' and add your name if you want it' : ''}.</li>
                <li>Fill in your details and accept the order. You’ll get a confirmation email.</li>
              </ol>
              <div className="flyer-url">{url.replace(/^https?:\/\//, '')}</div>
              {closes ? <div className="flyer-closes">Order by {closes}</div> : null}
            </div>
          </div>
        </div>
        <footer className="flyer-foot">
          {[org.storeName, org.collectionLocation, org.storePhone].filter(Boolean).join(' · ')}
          {org.replyToEmail ? ` · ${org.replyToEmail}` : ''}
        </footer>
      </article>
    </div>
  );
}
