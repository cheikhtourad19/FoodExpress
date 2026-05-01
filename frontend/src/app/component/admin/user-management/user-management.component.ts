import { Component, OnInit } from '@angular/core';
import { UserService } from '../../../service/user.service';
import { Page } from '../../../dto/Page';
import { UserDTO } from '../../../dto/auth/UserDTO';


@Component({
  selector: 'app-user-management',
  templateUrl: './user-management.component.html',
  styleUrl: './user-management.component.css'
})
export class UserManagementComponent implements OnInit {
  users: UserDTO[] = [];
  isLoading = false;
  errorMessage = '';
  showForm = false;
  selectedUser?: UserDTO;
  includeInactive = true;
  pageIndex = 0;
  pageSize = 10;
  totalPages = 0;
  totalElements = 0;

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.userService.getUsers(this.includeInactive, this.pageIndex, this.pageSize).subscribe({
      next: (page: Page<UserDTO>) => {
        this.users = page.content;
        this.totalPages = page.totalPages;
        this.totalElements = page.totalElements;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Impossible de charger les utilisateurs.';
        this.isLoading = false;
      }
    });
  }

  openCreateForm(): void {
    this.selectedUser = undefined;
    this.showForm = true;
  }

  openEditForm(user: UserDTO): void {
    this.selectedUser = user;
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.selectedUser = undefined;
  }

  onUserSaved(): void {
    this.closeForm();
    this.loadUsers();
  }

  deactivateUser(user: UserDTO): void {
    this.userService.deactivateUser(user.userId).subscribe({
      next: () => this.loadUsers(),
      error: () => (this.errorMessage = 'Impossible de désactiver l’utilisateur.')
    });
  }

  reactivateUser(user: UserDTO): void {
    this.userService.reactivateUser(user.userId).subscribe({
      next: () => this.loadUsers(),
      error: () => (this.errorMessage = 'Impossible de réactiver l’utilisateur.')
    });
  }

  prevPage(): void {
    if (this.pageIndex > 0) {
      this.pageIndex--;
      this.loadUsers();
    }
  }

  nextPage(): void {
    if (this.pageIndex < this.totalPages - 1) {
      this.pageIndex++;
      this.loadUsers();
    }
  }

  trackByUserId(_: number, user: UserDTO): number {
    return user.userId;
  }
}
