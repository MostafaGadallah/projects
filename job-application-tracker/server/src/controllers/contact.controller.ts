import { Request, Response, NextFunction } from "express";
import * as contactService from "../services/contact.service";

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const contact = await contactService.createContact(req.user!.userId, req.body);
    res.status(201).json({
      success: true,
      data: contact,
    });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await contactService.getContacts(req.user!.userId, req.query);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const contactId = req.params.id as string;
    const contact = await contactService.getContactById(req.user!.userId, contactId);
    res.status(200).json({
      success: true,
      data: contact,
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const contactId = req.params.id as string;
    const updated = await contactService.updateContact(req.user!.userId, contactId, req.body);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const contactId = req.params.id as string;
    const result = await contactService.deleteContact(req.user!.userId, contactId);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
