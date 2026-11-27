import { Request, Response, NextFunction } from "express";
import * as companyService from "../services/company.service";

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const company = await companyService.createCompany(req.user!.userId, req.body);
    res.status(201).json({
      success: true,
      data: company,
    });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await companyService.getCompanies(req.user!.userId, req.query);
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
    const companyId = req.params.id as string;
    const company = await companyService.getCompanyById(req.user!.userId, companyId);
    res.status(200).json({
      success: true,
      data: company,
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const companyId = req.params.id as string;
    const updated = await companyService.updateCompany(req.user!.userId, companyId, req.body);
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
    const companyId = req.params.id as string;
    const result = await companyService.deleteCompany(req.user!.userId, companyId);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
