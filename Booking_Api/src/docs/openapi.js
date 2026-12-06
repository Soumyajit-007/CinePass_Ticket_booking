const idParameter = (description = 'MongoDB ObjectId') => ({
  name: 'id', in: 'path', required: true, description,
  schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$', example: '665f1b2c3d4e5f6071829301' }
});

const jsonBody = (schema, required = true) => ({
  required,
  content: { 'application/json': { schema } }
});

const errorResponse = description => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } }
});

const auth = [{ bearerAuth: [] }];
const ok = description => ({ description, content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessMessage' } } } });

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'CinePass Ticket Booking API',
    version: '1.0.0',
    description: 'Complete API reference for CinePass. Use the Authorize button to enter a JWT as `Bearer <token>`. Create and verify an account, then sign in to obtain a token. Admin-only endpoints require a user with the admin role.'
  },
  servers: [{ url: '/api', description: 'Current CinePass API server' }],
  tags: [
    { name: 'Health', description: 'Service status' },
    { name: 'Authentication', description: 'Signup, email verification, login and profile' },
    { name: 'Movies', description: 'Public catalogue and admin movie management' },
    { name: 'Theaters', description: 'Admin theater and showtime management' },
    { name: 'Bookings', description: 'Ticket booking, tickets, history and reports' },
    { name: 'Admin', description: 'User administration and role management' }
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'], operationId: 'healthCheck', summary: 'Check API health', security: [],
        responses: {
          200: {
            description: 'API is running',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    status: { type: 'string', example: 'ok' }
                  }
                }
              }
            }
          }
        }
      }
    },
    '/auth/signup': {
      post: {
        tags: ['Authentication'], operationId: 'signup', summary: 'Create an account and send a verification email', security: [],
        requestBody: jsonBody({ $ref: '#/components/schemas/SignupRequest' }),
        responses: {
          201: ok('Account created; check the supplied email for a verification link.'),
          400: errorResponse('Missing required fields or password is shorter than 8 characters.'),
          409: errorResponse('An account already uses this email.'),
          500: errorResponse('Signup or email delivery failed.')
        }
      }
    },
    '/auth/verify-email': {
      post: {
        tags: ['Authentication'], operationId: 'verifyEmail', summary: 'Verify an email address', security: [],
        requestBody: jsonBody({ $ref: '#/components/schemas/VerifyEmailRequest' }),
        responses: { 200: ok('Email verified.'), 400: errorResponse('Missing, invalid or expired verification token.') }
      }
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'], operationId: 'login', summary: 'Sign in and receive a JWT', security: [],
        requestBody: jsonBody({ $ref: '#/components/schemas/LoginRequest' }),
        responses: {
          200: { description: 'Signed in', content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } } } },
          401: errorResponse('Email or password is incorrect.'), 403: errorResponse('Email must be verified before login.')
        }
      }
    },
    '/auth/profile': {
      get: {
        tags: ['Authentication'], operationId: 'getProfile', summary: 'Get the signed-in user profile', security: auth,
        responses: { 200: { description: 'User profile', content: { 'application/json': { schema: { $ref: '#/components/schemas/ProfileResponse' } } } }, 401: errorResponse('Authentication required or token expired.') }
      },
      patch: {
        tags: ['Authentication'], operationId: 'updateProfile', summary: 'Update profile fields and optionally upload a profile picture', security: auth,
        requestBody: { required: true, content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/ProfileUpdateRequest' }, encoding: { profilePicture: { contentType: 'image/jpeg, image/png, image/webp' } } } } },
        responses: { 200: { description: 'Profile updated', content: { 'application/json': { schema: { $ref: '#/components/schemas/ProfileResponse' } } } }, 400: errorResponse('Unsupported image or invalid profile fields.'), 401: errorResponse('Authentication required.'), 500: errorResponse('GCS upload or profile update failed.') }
      }
    },
    '/auth/profile-picture': {
      get: {
        tags: ['Authentication'], operationId: 'getProfilePicture', summary: 'Read the signed-in user’s private profile picture', security: auth,
        responses: {
          200: { description: 'Profile image bytes', content: { 'image/jpeg': { schema: { type: 'string', format: 'binary' } }, 'image/png': { schema: { type: 'string', format: 'binary' } }, 'image/webp': { schema: { type: 'string', format: 'binary' } } } },
          401: errorResponse('Authentication required.'), 404: errorResponse('No profile picture is available.')
        }
      }
    },
    '/movies': {
      get: {
        tags: ['Movies'], operationId: 'listMovies', summary: 'List active movies with theaters and showtimes', security: [],
        responses: { 200: { description: 'Movie catalogue', content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieListResponse' } } } } }
      },
      post: {
        tags: ['Movies'], operationId: 'createMovie', summary: 'Add a movie (admin)', security: auth,
        requestBody: jsonBody({ $ref: '#/components/schemas/MovieCreateRequest' }),
        responses: { 201: { description: 'Movie created', content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieResponse' } } } }, 400: errorResponse('Movie validation failed.'), 401: errorResponse('Authentication required.'), 403: errorResponse('Admin role required.') }
      }
    },
    '/movies/{id}': {
      parameters: [idParameter('Movie ID')],
      patch: {
        tags: ['Movies'], operationId: 'updateMovie', summary: 'Edit movie details (admin)', security: auth,
        requestBody: jsonBody({ $ref: '#/components/schemas/MovieUpdateRequest' }),
        responses: { 200: { description: 'Movie updated', content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieResponse' } } } }, 400: errorResponse('Invalid movie ID or fields.'), 401: errorResponse('Authentication required.'), 403: errorResponse('Admin role required.'), 404: errorResponse('Movie not found.') }
      },
      delete: {
        tags: ['Movies'], operationId: 'deleteMovie', summary: 'Deactivate a movie and its show listings (admin)', security: auth,
        responses: { 200: ok('Movie deactivated.'), 401: errorResponse('Authentication required.'), 403: errorResponse('Admin role required.'), 404: errorResponse('Movie not found.') }
      }
    },
    '/movies/{id}/theaters': {
      get: {
        tags: ['Movies'], operationId: 'listMovieTheaters', summary: 'List theaters and showtimes for a movie', security: [], parameters: [idParameter('Movie ID')],
        responses: { 200: { description: 'Theaters playing the movie', content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieTheatersResponse' } } } }, 400: errorResponse('Invalid movie ID.') }
      }
    },
    '/movies/{id}/poster': {
      get: {
        tags: ['Movies'], operationId: 'getMoviePoster', summary: 'Get a movie poster', security: [], parameters: [idParameter('Movie ID')],
        responses: { 200: { description: 'Poster image', content: { 'image/jpeg': { schema: { type: 'string', format: 'binary' } }, 'image/png': { schema: { type: 'string', format: 'binary' } }, 'image/webp': { schema: { type: 'string', format: 'binary' } } } }, 404: errorResponse('Poster not found.') }
      },
      post: {
        tags: ['Movies'], operationId: 'uploadMoviePoster', summary: 'Upload or replace a movie poster (admin)', security: auth, parameters: [idParameter('Movie ID')],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['poster'],
                properties: {
                  poster: { type: 'string', format: 'binary', description: 'JPEG, PNG or WebP; maximum 5 MB.' }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Poster uploaded',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    posterUrl: { type: 'string', example: '/api/movies/665f1b2c3d4e5f6071829301/poster' }
                  }
                }
              }
            }
          },
          400: errorResponse('Poster file is missing or unsupported.'),
          401: errorResponse('Authentication required.'),
          403: errorResponse('Admin role required.'),
          404: errorResponse('Active movie not found.')
        }
      }
    },
    '/theaters': {
      get: {
        tags: ['Theaters'], operationId: 'listTheaters', summary: 'List active theaters and screens (admin)', security: auth,
        responses: { 200: { description: 'Theater list', content: { 'application/json': { schema: { $ref: '#/components/schemas/TheaterListResponse' } } } }, 401: errorResponse('Authentication required.'), 403: errorResponse('Admin role required.') }
      },
      post: {
        tags: ['Theaters'], operationId: 'createTheater', summary: 'Create a theater and its screens (admin)', security: auth,
        requestBody: jsonBody({ $ref: '#/components/schemas/TheaterCreateRequest' }),
        responses: { 201: { description: 'Theater created', content: { 'application/json': { schema: { $ref: '#/components/schemas/TheaterResponse' } } } }, 400: errorResponse('Invalid theater fields.'), 401: errorResponse('Authentication required.'), 403: errorResponse('Admin role required.') }
      }
    },
    '/theaters/{id}/shows': {
      post: {
        tags: ['Theaters'], operationId: 'assignShow', summary: 'Assign a movie to a theater screen (admin)', security: auth, parameters: [idParameter('Theater ID')],
        requestBody: jsonBody({ $ref: '#/components/schemas/AssignShowRequest' }),
        responses: {
          201: {
            description: 'Show assigned',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    show: { $ref: '#/components/schemas/Show' }
                  }
                }
              }
            }
          },
          400: errorResponse('Invalid show details.'),
          401: errorResponse('Authentication required.'),
          403: errorResponse('Admin role required.'),
          404: errorResponse('Theater, screen or active movie not found.'),
          409: errorResponse('Show overlaps an existing show on the screen.')
        }
      }
    },
    '/bookings': {
      post: {
        tags: ['Bookings'], operationId: 'createBooking', summary: 'Book tickets and email the PDF confirmation', security: auth,
        requestBody: jsonBody({ $ref: '#/components/schemas/CreateBookingRequest' }),
        responses: { 201: { description: 'Booking confirmed; ticket PDF is available to download and is emailed when SMTP is configured.', content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateBookingResponse' } } } }, 400: errorResponse('IDs or ticket count are invalid.'), 401: errorResponse('Authentication required.'), 409: errorResponse('Show not found or there are not enough seats.') }
      }
    },
    '/bookings/history': {
      get: {
        tags: ['Bookings'], operationId: 'getBookingHistory', summary: 'Get the signed-in user’s booking history', security: auth,
        responses: { 200: { description: 'Booking history', content: { 'application/json': { schema: { $ref: '#/components/schemas/BookingHistoryResponse' } } } }, 401: errorResponse('Authentication required.') }
      }
    },
    '/bookings/{id}/ticket.pdf': {
      get: {
        tags: ['Bookings'], operationId: 'downloadTicket', summary: 'Download a booking confirmation PDF', security: auth, parameters: [idParameter('Booking ID')],
        responses: { 200: { description: 'PDF ticket', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } }, 401: errorResponse('Authentication required.'), 403: errorResponse('Only the booking owner or an admin may download this ticket.'), 404: errorResponse('Booking not found.') }
      }
    },
    '/bookings/{id}/email-ticket': {
      post: {
        tags: ['Bookings'], operationId: 'emailTicket', summary: 'Resend the ticket PDF by email', security: auth, parameters: [idParameter('Booking ID')],
        responses: { 200: { description: 'Email result', content: { 'application/json': { schema: { $ref: '#/components/schemas/EmailResult' } } } }, 401: errorResponse('Authentication required.'), 403: errorResponse('Only the booking owner or an admin may email this ticket.'), 404: errorResponse('Booking not found.'), 409: errorResponse('Only confirmed bookings can receive ticket emails.') }
      }
    },
    '/bookings/{id}/cancel': {
      post: {
        tags: ['Bookings'], operationId: 'cancelBooking', summary: 'Cancel an active booking and release seats', security: auth, parameters: [idParameter('Booking ID')],
        responses: {
          200: {
            description: 'Booking cancelled',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    booking: { $ref: '#/components/schemas/Booking' }
                  }
                }
              }
            }
          },
          401: errorResponse('Authentication required.'),
          404: errorResponse('Active booking not found or does not belong to this user.')
        }
      }
    },
    '/bookings/email-summary': {
      post: {
        tags: ['Bookings'], operationId: 'emailBookingSummary', summary: 'Email the booking history summary', security: auth,
        responses: { 200: { description: 'Summary email result', content: { 'application/json': { schema: { $ref: '#/components/schemas/EmailResult' } } } }, 401: errorResponse('Authentication required.') }
      }
    },
    '/bookings/reports/movies': {
      get: {
        tags: ['Bookings'], operationId: 'movieBookingReport', summary: 'Get confirmed tickets and booking totals by movie (admin)', security: auth,
        responses: { 200: { description: 'Movie booking totals', content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieReportResponse' } } } }, 401: errorResponse('Authentication required.'), 403: errorResponse('Admin role required.') }
      }
    },
    '/bookings/reports/theaters': {
      get: {
        tags: ['Bookings'], operationId: 'theaterBookingReport', summary: 'Get confirmed bookings grouped by theater, movie and show (admin)', security: auth,
        responses: { 200: { description: 'Theater booking totals', content: { 'application/json': { schema: { $ref: '#/components/schemas/TheaterReportResponse' } } } }, 401: errorResponse('Authentication required.'), 403: errorResponse('Admin role required.') }
      }
    },
    '/admin/users': {
      get: {
        tags: ['Admin'], operationId: 'listUsers', summary: 'List and filter users (admin)', security: auth,
        parameters: [
          { name: 'role', in: 'query', schema: { $ref: '#/components/schemas/RoleName' }, description: 'Filter by role.' },
          { name: 'verified', in: 'query', schema: { type: 'string', enum: ['true', 'false'] }, description: 'Filter by email verification status.' },
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Case-insensitive name or email search.' },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 25 } }
        ],
        responses: { 200: { description: 'Paginated user list', content: { 'application/json': { schema: { $ref: '#/components/schemas/AdminUsersResponse' } } } }, 400: errorResponse('Invalid role or verified filter.'), 401: errorResponse('Authentication required.'), 403: errorResponse('Admin role required.') }
      }
    },
    '/admin/users/{id}/role': {
      patch: {
        tags: ['Admin'], operationId: 'updateUserRole', summary: 'Change a user role (admin)', security: auth, parameters: [idParameter('User ID')],
        requestBody: jsonBody({ $ref: '#/components/schemas/UpdateRoleRequest' }),
        responses: { 200: { description: 'Role updated', content: { 'application/json': { schema: { $ref: '#/components/schemas/RoleUpdateResponse' } } } }, 400: errorResponse('Invalid user ID, role or self-role change.'), 401: errorResponse('Authentication required.'), 403: errorResponse('Admin role required.'), 404: errorResponse('User not found.'), 409: errorResponse('Target email is unverified or this is the last admin.') }
      }
    }
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Paste the JWT returned by POST /api/auth/login. Swagger adds the Bearer prefix.' }
    },
    schemas: {
      Error: { type: 'object', required: ['success', 'message'], properties: { success: { type: 'boolean', example: false }, message: { type: 'string', example: 'Authentication required' } } },
      SuccessMessage: { type: 'object', properties: { success: { type: 'boolean', example: true }, message: { type: 'string', example: 'Email verified.' } } },
      RoleName: { type: 'string', enum: ['user', 'admin'] },
      SignupRequest: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string', maxLength: 100, example: 'Alex Morgan' }, email: { type: 'string', format: 'email', example: 'alex@example.com' }, password: { type: 'string', minLength: 8, format: 'password', example: 'secure-password' } } },
      VerifyEmailRequest: { type: 'object', required: ['email', 'token'], properties: { email: { type: 'string', format: 'email' }, token: { type: 'string', description: 'Token from the verification link.' } } },
      LoginRequest: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password' } } },
      LoginResponse: { type: 'object', properties: { success: { type: 'boolean', example: true }, token: { type: 'string', description: 'Bearer JWT.' }, user: { $ref: '#/components/schemas/LoginUser' } } },
      LoginUser: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string', format: 'email' }, role: { $ref: '#/components/schemas/RoleName' } } },
      ProfileUser: { type: 'object', properties: { _id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string', format: 'email' }, phone: { type: 'string', nullable: true }, role: { type: 'object', properties: { _id: { type: 'string' }, name: { $ref: '#/components/schemas/RoleName' } } }, isEmailVerified: { type: 'boolean' }, profilePicture: { type: 'string', nullable: true, description: 'Authenticated API path to the profile picture, if uploaded.', example: '/api/auth/profile-picture' }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
      ProfileResponse: { type: 'object', properties: { success: { type: 'boolean' }, user: { $ref: '#/components/schemas/ProfileUser' } } },
      ProfileUpdateRequest: { type: 'object', properties: { name: { type: 'string', maxLength: 100 }, phone: { type: 'string' }, profilePicture: { type: 'string', format: 'binary', description: 'Optional JPEG, PNG or WebP image; maximum 5 MB.' } } },
      Movie: { type: 'object', properties: { _id: { type: 'string' }, name: { type: 'string' }, genre: { type: 'array', items: { type: 'string' } }, language: { type: 'string' }, durationMinutes: { type: 'integer', minimum: 1 }, cast: { type: 'array', items: { type: 'string' } }, director: { type: 'string', nullable: true }, releaseDate: { type: 'string', format: 'date-time', nullable: true }, posterUrl: { type: 'string', nullable: true }, isActive: { type: 'boolean' }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
      MovieListItem: { allOf: [{ $ref: '#/components/schemas/Movie' }, { type: 'object', properties: { theaterCount: { type: 'integer' }, theaters: { type: 'array', items: { $ref: '#/components/schemas/MovieTheater' } } } }] },
      MovieCreateRequest: { type: 'object', required: ['name', 'language', 'durationMinutes'], properties: { name: { type: 'string' }, genre: { type: 'array', items: { type: 'string' } }, language: { type: 'string' }, durationMinutes: { type: 'integer', minimum: 1 }, cast: { type: 'array', items: { type: 'string' } }, director: { type: 'string' }, releaseDate: { type: 'string', format: 'date' }, posterUrl: { type: 'string', format: 'uri', nullable: true } } },
      MovieUpdateRequest: {
        type: 'object',
        description: 'All fields are optional for PATCH.',
        properties: {
          name: { type: 'string' },
          genre: { type: 'array', items: { type: 'string' } },
          language: { type: 'string' },
          durationMinutes: { type: 'integer', minimum: 1 },
          cast: { type: 'array', items: { type: 'string' } },
          director: { type: 'string' },
          releaseDate: { type: 'string', format: 'date' },
          posterUrl: { type: 'string', format: 'uri', nullable: true },
          isActive: { type: 'boolean' }
        }
      },
      MovieResponse: { type: 'object', properties: { success: { type: 'boolean' }, movie: { $ref: '#/components/schemas/Movie' } } },
      MovieListResponse: { type: 'object', properties: { success: { type: 'boolean' }, count: { type: 'integer' }, movies: { type: 'array', items: { $ref: '#/components/schemas/MovieListItem' } } } },
      MovieTheater: { type: 'object', properties: { theaterId: { type: 'string' }, theaterName: { type: 'string' }, name: { type: 'string' }, location: { type: 'string' }, screenNumber: { type: 'integer' }, shows: { type: 'array', items: { $ref: '#/components/schemas/ShowAvailability' } } } },
      MovieTheatersResponse: { type: 'object', properties: { success: { type: 'boolean' }, movieId: { type: 'string' }, theaters: { type: 'array', items: { $ref: '#/components/schemas/ShowTheater' } } } },
      ShowAvailability: { type: 'object', properties: { showId: { type: 'string' }, startsAt: { type: 'string', format: 'date-time' }, endsAt: { type: 'string', format: 'date-time' }, availableSeats: { type: 'integer' } } },
      ShowTheater: { allOf: [{ $ref: '#/components/schemas/MovieTheater' }] },
      TheaterCreateRequest: { type: 'object', required: ['name', 'location', 'numberOfScreens'], properties: { name: { type: 'string' }, location: { type: 'string' }, numberOfScreens: { type: 'integer', minimum: 1 } } },
      Theater: { type: 'object', properties: { _id: { type: 'string' }, name: { type: 'string' }, location: { type: 'string' }, isActive: { type: 'boolean' }, screens: { type: 'array', items: { $ref: '#/components/schemas/Screen' } }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
      Screen: { type: 'object', properties: { _id: { type: 'string' }, screenNumber: { type: 'integer' }, shows: { type: 'array', items: { $ref: '#/components/schemas/Show' } } } },
      Show: { type: 'object', properties: { _id: { type: 'string' }, movie: { type: 'string', description: 'Movie ObjectId.' }, startsAt: { type: 'string', format: 'date-time' }, endsAt: { type: 'string', format: 'date-time' }, capacity: { type: 'integer' }, availableSeats: { type: 'integer' }, isActive: { type: 'boolean' } } },
      TheaterResponse: { type: 'object', properties: { success: { type: 'boolean' }, theater: { $ref: '#/components/schemas/Theater' } } },
      TheaterListResponse: { type: 'object', properties: { success: { type: 'boolean' }, theaters: { type: 'array', items: { $ref: '#/components/schemas/Theater' } } } },
      AssignShowRequest: { type: 'object', required: ['screenNumber', 'movieId', 'startsAt', 'endsAt', 'capacity'], properties: { screenNumber: { type: 'integer', minimum: 1 }, movieId: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' }, startsAt: { type: 'string', format: 'date-time', description: 'ISO 8601 datetime.' }, endsAt: { type: 'string', format: 'date-time', description: 'Must be after startsAt.' }, capacity: { type: 'integer', minimum: 1 } } },
      CreateBookingRequest: { type: 'object', required: ['movieId', 'theaterId', 'showId', 'ticketCount'], properties: { movieId: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' }, theaterId: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' }, showId: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' }, ticketCount: { type: 'integer', minimum: 1 } } },
      Booking: { type: 'object', properties: { _id: { type: 'string' }, user: { type: 'string' }, movie: { oneOf: [{ type: 'string' }, { type: 'object', properties: { _id: { type: 'string' }, name: { type: 'string' }, language: { type: 'string' } } }] }, theater: { oneOf: [{ type: 'string' }, { type: 'object', properties: { _id: { type: 'string' }, name: { type: 'string' }, location: { type: 'string' } } }] }, screenNumber: { type: 'integer' }, showId: { type: 'string' }, startsAt: { type: 'string', format: 'date-time' }, ticketCount: { type: 'integer' }, status: { type: 'string', enum: ['confirmed', 'cancelled'] }, cancelledAt: { type: 'string', format: 'date-time', nullable: true }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
      CreateBookingResponse: { type: 'object', properties: { success: { type: 'boolean' }, booking: { $ref: '#/components/schemas/Booking' }, ticketDownloadUrl: { type: 'string' }, ticketEmailSent: { type: 'boolean' }, message: { type: 'string' } } },
      BookingHistoryResponse: { type: 'object', properties: { success: { type: 'boolean' }, bookings: { type: 'array', items: { $ref: '#/components/schemas/Booking' } } } },
      EmailResult: { type: 'object', properties: { success: { type: 'boolean' }, sent: { type: 'boolean' }, message: { type: 'string' } } },
      MovieReportResponse: { type: 'object', properties: { success: { type: 'boolean' }, report: { type: 'array', items: { type: 'object', properties: { movieId: { type: 'string' }, movieName: { type: 'string' }, totalTickets: { type: 'integer' }, bookingCount: { type: 'integer' } } } } } },
      TheaterReportResponse: { type: 'object', properties: { success: { type: 'boolean' }, report: { type: 'array', items: { type: 'object', properties: { theaterId: { type: 'string' }, theaterName: { type: 'string' }, movieName: { type: 'string' }, showId: { type: 'string' }, startsAt: { type: 'string', format: 'date-time' }, screenNumber: { type: 'integer' }, totalTickets: { type: 'integer' }, bookingCount: { type: 'integer' } } } } } },
      AdminUser: { type: 'object', properties: { _id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string', format: 'email' }, role: { type: 'object', properties: { _id: { type: 'string' }, name: { $ref: '#/components/schemas/RoleName' } } }, isEmailVerified: { type: 'boolean' }, phone: { type: 'string', nullable: true }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
      AdminUsersResponse: { type: 'object', properties: { success: { type: 'boolean' }, users: { type: 'array', items: { $ref: '#/components/schemas/AdminUser' } }, pagination: { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, pages: { type: 'integer' } } } } },
      UpdateRoleRequest: { type: 'object', required: ['role'], properties: { role: { $ref: '#/components/schemas/RoleName' } } },
      RoleUpdateResponse: { type: 'object', properties: { success: { type: 'boolean' }, user: { $ref: '#/components/schemas/AdminUser' }, message: { type: 'string' } } }
    }
  }
};
