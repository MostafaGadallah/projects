import { Request, Response } from 'express';

export function placeholderHandler(routeName: string) {
  return (_req: Request, res: Response): void => {
    res.status(501).json({
      success: false,
      message: `${routeName} API route is not implemented yet`,
    });
  };
}
