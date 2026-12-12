package kz.kayak.bookkeeper.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.filter.OncePerRequestFilter;

/** Authenticates `Authorization: Bearer <token>` requests issued by {@link SessionTokenService}. */
public class BearerTokenAuthenticationFilter extends OncePerRequestFilter {
    public static final String PREFIX = "Bearer ";
    private final SessionTokenService tokens;
    private final UserDetailsService users;

    public BearerTokenAuthenticationFilter(SessionTokenService tokens, UserDetailsService users) {
        this.tokens = tokens;
        this.users = users;
    }

    public static String bearerToken(HttpServletRequest request) {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        return header != null && header.startsWith(PREFIX) ? header.substring(PREFIX.length()).trim() : null;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String token = bearerToken(request);
        if (token != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            tokens.loginFor(token).ifPresent(login -> {
                try {
                    // Load the account on every request so a removed user or changed role applies at once.
                    UserDetails user = users.loadUserByUsername(login);
                    var authentication = new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                } catch (UsernameNotFoundException ignored) {
                    tokens.revoke(token);
                }
            });
        }
        chain.doFilter(request, response);
    }
}
