import { Sigil } from './sigil';

export function GatewayDescription({
  destination,
  opened,
}: {
  destination: string;
  opened: boolean;
}) {
  return (
    <span className="gateway-destination">
      <Sigil name={opened ? 'unlock' : 'lock'} size={16} />
      {opened ? 'Path opened to ' : 'Opens a path to '}
      {destination}
    </span>
  );
}
