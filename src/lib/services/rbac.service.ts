import { NextRequest } from 'next/server';
import { User, UserRole, Permission } from '../types';
import { z } from 'zod';

// Mock JWT verification - in production, use proper JWT library
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export const rolePermissions: Record<UserRole, Permission[]> = {
  owner: [
    'documents:upload', 'documents:delete', 'extractions:read', 
    'extractions:review', 'forms:submit', 'forms:approve', 
    'accounting:sync', 'admin:manage'
  ],
  accountant: [
    'documents:upload', 'extractions:read', 'extractions:review',
    'forms:submit', 'accounting:sync'
  ],
  viewer: ['extractions:read'],
  admin: [
    'documents:upload', 'documents:delete', 'extractions:read', 
    'extractions:review', 'forms:submit', 'forms:approve', 
    'accounting:sync', 'admin:manage'
  ]
};

export async function authenticateUser(request: NextRequest): Promise<User> {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Unauthorized: Missing or invalid token');
  }
  
  const token = authHeader.substring(7);
  
  try {
    // In production: verify JWT signature properly
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      throw new Error('Unauthorized: Token expired');
    }
    
    const user: User = {
      id: payload.sub,
      email: payload.email,
      role: payload.role as UserRole,
      permissions: rolePermissions[payload.role as UserRole] || [],
      companyId: payload.companyId,
    };
    
    return user;
  } catch (error) {
    throw new Error('Unauthorized: Invalid token');
  }
}

export async function checkPermission(
  user: User, 
  requiredPermission: Permission
): Promise<void> {
  if (!user.permissions.includes(requiredPermission) && user.role !== 'owner') {
    throw new Error('Forbidden: Insufficient permissions');
  }
}

export async function requireApprovalWorkflow(
  user: User, 
  formType: string
): Promise<boolean> {
  // Owners can bypass approval for customs submissions
  if (user.role === 'owner') return false;
  
  // Accountants need approval for certain forms
  if (user.role === 'accountant' && ['CBP7501', 'EUR1'].includes(formType)) {
    return true;
  }
  
  return false;
}

export function canReviewExtractions(user: User): boolean {
  return user.permissions.includes('extractions:review') || user.role === 'owner';
}

export function canDeleteDocuments(user: User): boolean {
  return user.permissions.includes('documents:delete') || user.role === 'owner';
}
