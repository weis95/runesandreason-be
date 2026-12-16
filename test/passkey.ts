import { isoCBOR } from '@simplewebauthn/server/helpers';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';

// Disposable platform authenticator using a P-256 key and "none" attestation.
export function testPasskey(site: string) {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const jwk = publicKey.export({ format: 'jwk' });
  const id = randomBytes(32);
  const key = isoCBOR.encode(
    new Map<number, number | Uint8Array>([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, Buffer.from(jwk.x!, 'base64url')],
      [-3, Buffer.from(jwk.y!, 'base64url')],
    ]),
  );
  const hash = (value: string | Buffer) => createHash('sha256').update(value).digest();
  const rp = hash(new URL(site).hostname);
  return (challenge: string, register = false, origin = site, verified = true) => {
    const client = Buffer.from(
      JSON.stringify({ type: register ? 'webauthn.create' : 'webauthn.get', challenge, origin }),
    );
    const data = Buffer.concat([
      rp,
      Buffer.from([(register ? 64 : 0) | (verified ? 5 : 1), 0, 0, 0, 0]),
    ]);
    const proof = register
      ? {
          attestationObject: Buffer.from(
            isoCBOR.encode(
              new Map<string, string | Uint8Array | Map<number, number>>([
                ['fmt', 'none'],
                ['attStmt', new Map()],
                ['authData', Buffer.concat([data, Buffer.alloc(17), Buffer.from([32]), id, key])],
              ]),
            ),
          ).toString('base64url'),
        }
      : {
          authenticatorData: data.toString('base64url'),
          signature: sign('sha256', Buffer.concat([data, hash(client)]), privateKey).toString(
            'base64url',
          ),
        };
    return {
      id: id.toString('base64url'),
      rawId: id.toString('base64url'),
      type: 'public-key',
      clientExtensionResults: {},
      response: { clientDataJSON: client.toString('base64url'), ...proof },
    };
  };
}
