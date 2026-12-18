// Controller HTTP tipis untuk direktori public key (Arch §7.2).

import type { Request, Response } from "express";
import type { PublicKeysService } from "../services/publicKeys.service.ts";
import { validatePublishBody } from "../validation/publishBody.ts";
import {
  validateFingerprintParam,
  validateIdParam,
  validateSearchQuery,
} from "../validation/query.ts";

export class PublicKeysController {
  private readonly service: PublicKeysService;

  constructor(service: PublicKeysService) {
    this.service = service;
  }

  publish = (req: Request, res: Response): void => {
    const validated = validatePublishBody(req.body);
    const created = this.service.publish(validated);
    res.status(201).json({ data: created });
  };

  search = (req: Request, res: Response): void => {
    const params = validateSearchQuery(req.query as Record<string, unknown>);
    const result = this.service.search(params);
    res.status(200).json(result);
  };

  getByFingerprint = (req: Request, res: Response): void => {
    const fp = validateFingerprintParam(req.params.fp ?? "");
    const record = this.service.getByFingerprint(fp);
    res.status(200).json({ data: record });
  };

  getById = (req: Request, res: Response): void => {
    const id = validateIdParam(req.params.id ?? "");
    const record = this.service.getById(id);
    res.status(200).json({ data: record });
  };
}
