import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { BookService } from '../../services/book.service';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { BookCreate, Book } from '../../models/book.model';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-add-book',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-book.component.html',
  styleUrls: ['./add-book.component.css']
})
export class AddBookComponent implements OnInit {
  bookForm!: FormGroup;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  isEditMode = false;
  bookId: string | null = null;

  constructor(
    private fb: FormBuilder,
    private bookService: BookService,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.checkEditMode();
  }

  initializeForm(): void {
    this.bookForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      author: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      isbn: ['', [Validators.required]], // Simplified to accept any input
      publicationYear: ['', [Validators.required, Validators.min(1900), Validators.max(new Date().getFullYear())]],
      genre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
      description: ['', [Validators.maxLength(500)]],
      price: ['', [Validators.required, Validators.min(0.01), Validators.max(1000)]],
      stock: ['', [Validators.required, Validators.min(0), Validators.max(10000)]],
      coverImage: ['', [Validators.pattern(/\.(jpeg|jpg|gif|png)$/)]]
    });
  }

  // Getter methods for form controls
  get title() { return this.bookForm.get('title'); }
  get author() { return this.bookForm.get('author'); }
  get isbn() { return this.bookForm.get('isbn'); }
  get publicationYear() { return this.bookForm.get('publicationYear'); }
  get genre() { return this.bookForm.get('genre'); }
  get description() { return this.bookForm.get('description'); }
  get price() { return this.bookForm.get('price'); }
  get stock() { return this.bookForm.get('stock'); }
  get coverImage() { return this.bookForm.get('coverImage'); }

  // Removed admin-only restriction - now anyone can add books

  checkEditMode(): void {
    this.route.queryParams.subscribe(params => {
      this.bookId = params['id'];
      if (this.bookId) {
        this.isEditMode = true;
        this.loadBookData();
      }
    });
  }

  loadBookData(): void {
    if (this.bookId) {
      this.isLoading = true;
      this.bookService.getBook(this.bookId).subscribe({
        next: (book: Book) => {
          this.bookForm.patchValue({
            title: book.title,
            author: book.author,
            isbn: book.isbn,
            publicationYear: book.publicationYear,
            genre: book.genre,
            description: book.description,
            price: book.price,
            stock: book.stock,
            coverImage: book.coverImage
          });
          this.isLoading = false;
        },
        error: (error: any) => {
          console.error('Error loading book:', error);
          this.errorMessage = 'Failed to load book data. Please try again.';
          this.isLoading = false;
        }
      });
    }
  }

  onSubmit(): void {
    if (this.bookForm.invalid) {
      this.markFormGroupTouched(this.bookForm);
      return;
    }

    // Prevent multiple submissions
    if (this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const bookData = this.bookForm.value;

    if (this.isEditMode && this.bookId) {
      this.bookService.updateBook(this.bookId, bookData).subscribe({
        next: (response) => {
          this.isLoading = false;
          this.successMessage = 'Book updated successfully!';
          setTimeout(() => {
            this.router.navigate(['/books']);
          }, 2000);
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = error.error?.message || 'Failed to update book. Please try again.';
          console.error('Update error:', error);
        }
      });
    } else {
      this.bookService.createBook(bookData).subscribe({
        next: (response) => {
          this.isLoading = false;
          this.successMessage = 'Book added successfully!';
          setTimeout(() => {
            this.router.navigate(['/books']);
          }, 2000);
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = error.error?.message || 'Failed to add book. Please try again.';
          console.error('Create error:', error);
        }
      });
    }
  }

  onCancel(): void {
    this.router.navigate(['/books']);
  }

  // Helper method to mark all form controls as touched
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }
}
