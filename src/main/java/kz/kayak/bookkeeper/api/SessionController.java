package kz.kayak.bookkeeper.api;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import kz.kayak.bookkeeper.api.dto.SessionTokenRequest;
import kz.kayak.bookkeeper.api.dto.SessionTokenView;
import kz.kayak.bookkeeper.security.AccountService;
import kz.kayak.bookkeeper.security.BearerTokenAuthenticationFilter;
import kz.kayak.bookkeeper.security.SessionTokenService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Вход", description = "Токены входа для веб-интерфейса")
public class SessionController {
    private final SessionTokenService tokens;
    private final AccountService accounts;

    public SessionController(SessionTokenService tokens, AccountService accounts) {
        this.tokens = tokens;
        this.accounts = accounts;
    }

    @Operation(summary = "Получить токен входа по логину и паролю (HTTP Basic)",
            description = "Токен действует 12 часов, с remember=true — 30 дней. Получить новый токен можно только по паролю, не по другому токену.")
    @PostMapping("/token")
    @ResponseStatus(HttpStatus.CREATED)
    public SessionTokenView token(Authentication authentication, HttpServletRequest request,
                                  @RequestBody(required = false) SessionTokenRequest body) {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith("Basic "))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Token requires login and password");
        var issued = tokens.issue(authentication.getName(), body != null && body.rememberRequested());
        return new SessionTokenView(issued.token(), issued.expiresAt(), accounts.currentAccount(authentication.getName()));
    }

    @Operation(summary = "Выйти: отозвать текущий токен")
    @DeleteMapping("/token")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request) {
        tokens.revoke(BearerTokenAuthenticationFilter.bearerToken(request));
    }
}
