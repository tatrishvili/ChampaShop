// Shapes returned by the dummyjson auth API (dummyjson.com/docs/auth).

/** The authenticated user, as returned by GET /auth/me. */
export interface AuthUser {
  id: number
  username: string
  email: string
  firstName: string
  lastName: string
  gender: string
  image: string
}

/** POST /auth/login returns the user fields plus a token pair. */
export interface LoginResponse extends AuthUser {
  accessToken: string
  refreshToken: string
}

/** POST /auth/refresh returns a fresh token pair. */
export interface RefreshResponse {
  accessToken: string
  refreshToken: string
}

/**
 * Contact fields of GET /auth/me used to prefill the checkout. The endpoint
 * returns the whole user record: only these fields are kept.
 */
export interface AuthContact {
  firstName: string
  lastName: string
  phone: string
  address: {
    address: string
    city: string
    postalCode: string
  }
}
