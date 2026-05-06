import { Component, EventEmitter, Output, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UserRole } from 'src/models/user.model';

@Component({
  selector: 'app-user-form',
  templateUrl: './user-form.component.html',
  styleUrls: ['./user-form.component.scss'],
})
export class UserFormComponent implements OnInit {
  @Output() userAdded = new EventEmitter<{
    name: string;
    email: string;
    role: UserRole;
  }>();
  @Output() cancelled = new EventEmitter<void>();

  form!: FormGroup;
  isSubmitting = false;

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      name: [
        '',
        [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(50),
          Validators.pattern(/^[a-zA-Z\s'-]+$/),
        ],
      ],
      email: [
        '',
        [Validators.required, Validators.email, Validators.maxLength(100)],
      ],
      role: ['', [Validators.required]],
    });
  }

  get name() {
    return this.form.get('name')!;
  }
  get email() {
    return this.form.get('email')!;
  }
  get role() {
    return this.form.get('role')!;
  }

  getNameError(): string {
    if (this.name.hasError('required')) return 'Name is required.';
    if (this.name.hasError('minlength'))
      return 'Name must be at least 2 characters.';
    if (this.name.hasError('maxlength'))
      return 'Name cannot exceed 50 characters.';
    if (this.name.hasError('pattern'))
      return 'Name can only contain letters, spaces, hyphens, and apostrophes.';
    return '';
  }

  getEmailError(): string {
    if (this.email.hasError('required')) return 'Email is required.';
    if (this.email.hasError('email'))
      return 'Please enter a valid email address.';
    if (this.email.hasError('maxlength'))
      return 'Email cannot exceed 100 characters.';
    return '';
  }

  getRoleError(): string {
    if (this.role.hasError('required')) return 'Please select a role.';
    return '';
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.isSubmitting = true;
    // Simulate brief async op for UX
    setTimeout(() => {
      this.userAdded.emit({
        name: this.form.value.name,
        email: this.form.value.email,
        role: this.form.value.role as UserRole,
      });
      this.isSubmitting = false;
    }, 400);
  }

  onCancel(): void {
    this.cancelled.emit();
  }
}
