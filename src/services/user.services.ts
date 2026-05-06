import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { User, UserRole } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly _users$ = new BehaviorSubject<User[]>([
    {
      id: this.generateId(),
      name: 'Alice Johnson',
      email: 'alice@example.com',
      role: 'Admin',
      createdAt: new Date('2024-01-10'),
    },
    {
      id: this.generateId(),
      name: 'Bob Williams',
      email: 'bob@example.com',
      role: 'Editor',
      createdAt: new Date('2024-02-15'),
    },
    {
      id: this.generateId(),
      name: 'Carol Smith',
      email: 'carol@example.com',
      role: 'Viewer',
      createdAt: new Date('2024-03-05'),
    },
    {
      id: this.generateId(),
      name: 'David Chen',
      email: 'david@example.com',
      role: 'Editor',
      createdAt: new Date('2024-03-22'),
    },
    {
      id: this.generateId(),
      name: 'Eva Martinez',
      email: 'eva@example.com',
      role: 'Viewer',
      createdAt: new Date('2024-04-01'),
    },
  ]);

  readonly users$: Observable<User[]> = this._users$.asObservable();

  addUser(data: { name: string; email: string; role: UserRole }): void {
    const newUser: User = {
      id: this.generateId(),
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      role: data.role,
      createdAt: new Date(),
    };
    this._users$.next([...this._users$.getValue(), newUser]);
  }

  getRoleCounts(): Record<UserRole, number> {
    const users = this._users$.getValue();
    return {
      Admin: users.filter((u) => u.role === 'Admin').length,
      Editor: users.filter((u) => u.role === 'Editor').length,
      Viewer: users.filter((u) => u.role === 'Viewer').length,
    };
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 10);
  }
}
