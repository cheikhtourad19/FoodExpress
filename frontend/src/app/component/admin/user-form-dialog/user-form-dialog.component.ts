import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { UserCreateDTO, UserDTO, UserUpdateDTO } from '../../../dto/auth/UserDTO';
import { FormBuilder, Validators } from '@angular/forms';
import { UserService } from '../../../service/user.service';

@Component({
  selector: 'app-user-form-dialog',
  templateUrl: './user-form-dialog.component.html',
  styleUrl: './user-form-dialog.component.css'
})
export class UserFormDialogComponent implements OnChanges, OnInit {
  @Input() user?: UserDTO;
  @Output() close = new EventEmitter<void>();
  @Output() userSaved = new EventEmitter<void>();

  form: any;
  isEditMode = false;
  errorMessage = '';
  isLoading = false;
  availableRoles = ['ROLE_USER', 'ROLE_ADMIN'];

  constructor(
    private fb: FormBuilder,
    private userService: UserService
  ) {
    this.form = this.fb.group({
      userId: [null],
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: [''],
      address: [''],
      roles: [['ROLE_USER']],
      active: [true]
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['user']) {
      this.isEditMode = !!this.user?.userId;
      this.initForm();
    }
  }

  ngOnInit(): void {
    this.isEditMode = !!this.user?.userId;
    this.initForm();
  }

  private initForm(): void {
    this.form.patchValue({
      userId: this.user?.userId ?? null,
      username: this.user?.username ?? '',
      email: this.user?.email ?? '',
      password: '',
      address: this.user?.address ?? '',
      roles: this.user?.roles || ['ROLE_USER'],
      active: this.user?.active !== undefined ? this.user.active : true
    });

    const passwordControl = this.form.get('password');
    if (this.isEditMode) {
      passwordControl?.clearValidators();
    } else {
      passwordControl?.setValidators([Validators.required, Validators.minLength(6)]);
    }
    passwordControl?.updateValueAndValidity();
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.isLoading = true;
      const userData: any = { ...this.form.getRawValue() };

      if (this.isEditMode && !userData.password) {
        delete userData.password;
      }

      const operation = this.isEditMode ?
        this.userService.updateUser(userData.userId!, userData as UserUpdateDTO) :
        this.userService.createUser(userData as UserCreateDTO);

      operation.subscribe({
        next: () => {
          this.isLoading = false;
          this.userSaved.emit();
        },
        error: (error) => {
          this.errorMessage = error?.error?.message || error?.message || 'Impossible d’enregistrer l’utilisateur';
          this.isLoading = false;
        }
      });
    }
  }

  toggleRole(role: string): void {
    const roles = ((this.form.get('roles')?.value as string[]) || []).slice();
    const index = roles.indexOf(role);

    if (index === -1) {
      roles.push(role);
    } else {
      roles.splice(index, 1);
    }

    this.form.patchValue({ roles });
  }
}
