import alicePrivPem from "../../../fixtures/alice.private.pem?raw";
import alicePubPem from "../../../fixtures/alice.public.pem?raw";
import charliePubPem from "../../../fixtures/charlie.public.pem?raw";
import originalRaw from "../../../fixtures/original.txt?raw";
import otherRaw from "../../../fixtures/other.txt?raw";
import sampleSigText from "../../../fixtures/sample.sig.json?raw";
import tamperedRaw from "../../../fixtures/tampered.txt?raw";
import vectors from "../../../fixtures/vectors.json";
import { utf8Encode } from "./encoding.ts";

export {
  alicePrivPem,
  alicePubPem,
  charliePubPem,
  sampleSigText,
  vectors,
};

export const originalBytes = utf8Encode(originalRaw);
export const tamperedBytes = utf8Encode(tamperedRaw);
export const otherBytes = utf8Encode(otherRaw);
