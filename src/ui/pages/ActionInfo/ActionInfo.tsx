import React, { useMemo } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import type {
  ActionContent,
  AddressAction,
  Amount,
  Approval,
  Transfer,
} from 'src/modules/zerion-api/requests/wallet-get-actions';
import { capitalize } from 'src/shared/capitalize';
import { invariant } from 'src/shared/invariant';
import { isNumeric } from 'src/shared/isNumeric';
import { formatPriceValue } from 'src/shared/units/formatPriceValue';
import { formatTokenValue } from 'src/shared/units/formatTokenValue';
import { NavigationTitle } from 'src/ui/components/NavigationTitle';
import { PageColumn } from 'src/ui/components/PageColumn';
import { TokenIcon } from 'src/ui/ui-kit/TokenIcon';
import { ExplorerInfo } from './ExplorerInfo';
import { FeeLine } from './FeeLine';
import { LabelLine } from './LabelLine';
import { RateLine } from './RateLine';
import * as styles from './styles.module.css';

const formatter = new Intl.DateTimeFormat('en', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function amountText(amount: Amount | null, direction?: 'in' | 'out') {
  if (!amount) return null;
  const sign = direction === 'out' ? '−' : direction === 'in' ? '+' : '';
  const fiat = amount.value == null ? 'N/A' : formatPriceValue(amount.value, 'en', amount.currency);
  return (
    <>
      <strong>
        {sign}
        {formatTokenValue(amount.quantity)}
      </strong>
      <small>{fiat}</small>
    </>
  );
}

function Asset({ item }: { item: Transfer | Approval }) {
  const asset = item.fungible;
  const nft = item.nft;
  const name =
    asset?.name ||
    nft?.metadata?.name ||
    ('collection' in item ? item.collection?.name : null) ||
    'Asset';
  const icon =
    asset?.iconUrl ||
    nft?.metadata?.content?.imagePreviewUrl ||
    ('collection' in item ? item.collection?.iconUrl : null);
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '36px 1fr auto',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <TokenIcon size={36} src={icon} symbol={asset?.symbol || name} />
      <span>{name}</span>
      <span style={{ display: 'grid', textAlign: 'right' }}>
        {'unlimited' in item && item.unlimited ? (
          <strong>Unlimited</strong>
        ) : (
          amountText(item.amount, 'direction' in item ? item.direction : undefined)
        )}
      </span>
    </div>
  );
}

function Content({ content }: { content: ActionContent | null }) {
  if (!content) return null;
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {content.approvals?.length ? <small>Allow to spend</small> : null}
      {content.approvals?.map((item, index) => (
        <Asset key={`a${index}`} item={item} />
      ))}
      {content.transfers?.filter((item) => item.direction === 'out').length ? (
        <small>Sent</small>
      ) : null}
      {content.transfers
        ?.filter((item) => item.direction === 'out')
        .map((item, index) => (
          <Asset key={`o${index}`} item={item} />
        ))}
      {content.transfers?.filter((item) => item.direction === 'in').length ? (
        <small>Received</small>
      ) : null}
      {content.transfers
        ?.filter((item) => item.direction === 'in')
        .map((item, index) => (
          <Asset key={`i${index}`} item={item} />
        ))}
    </div>
  );
}

export function ActionInfo() {
  const navigate = useNavigate();
  const { act_index: indexValue } = useParams();
  const location = useLocation();
  invariant(!indexValue || isNumeric(indexValue), 'actIndex should be a number or be empty');
  const action = (location.state as { addressAction?: AddressAction } | null)?.addressAction;
  const index = indexValue ? Number(indexValue) : undefined;
  const target = index == null ? action : action?.acts?.at(index);
  const date = useMemo(
    () => (action?.timestamp ? formatter.format(new Date(action.timestamp)) : null),
    [action?.timestamp],
  );
  if (!action || !target) {
    return (
      <PageColumn>
        Sorry, action not found. Please, go back and select it from the history again.
      </PageColumn>
    );
  }
  const failed = target.status === 'failed' || target.status === 'dropped';
  return (
    <PageColumn>
      <NavigationTitle
        documentTitle="Action info"
        title={
          <div>
            <strong>
              {target.type.displayValue}
              {failed ? ` (${capitalize(target.status)})` : ''}
            </strong>
            <small>{date}</small>
          </div>
        }
      />
      <main style={{ display: 'grid', gap: 16, marginTop: 16 }}>
        {index != null || action.acts?.length === 1 ? (
          <Content content={target.content} />
        ) : (
          action.acts?.map((act, actIndex) => (
            <button
              type="button"
              className={styles.act}
              key={actIndex}
              onClick={() =>
                navigate(`/action/${action.id}/${actIndex}`, { state: { addressAction: action } })
              }
            >
              <strong>{act.type.displayValue}</strong>
              <Content content={act.content} />
              <span className={styles.actArrow}>›</span>
            </button>
          ))
        )}
        <section style={{ display: 'grid', gap: 20, padding: 16 }}>
          {target.transaction ? <ExplorerInfo transaction={target.transaction} /> : null}
          {target.label ? (
            <LabelLine
              label={target.label}
              chain={target.transaction?.chain.id ?? null}
              actType={target.type.value}
            />
          ) : null}
          {'rate' in target && target.rate ? <RateLine rate={target.rate} /> : null}
          {action.fee ? <FeeLine fee={action.fee} /> : null}
        </section>
      </main>
    </PageColumn>
  );
}
