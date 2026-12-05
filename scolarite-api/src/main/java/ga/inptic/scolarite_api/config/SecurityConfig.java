package ga.inptic.scolarite_api.config;

import ga.inptic.scolarite_api.repository.UtilisateurRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public UserDetailsService userDetailsService(UtilisateurRepository utilisateurRepository) {
        return email -> utilisateurRepository.findByEmail(email)
                .map(u -> User.builder()
                        .username(u.getEmail())
                        .password(u.getMotDePasse())
                        .roles(u.getRole().name())
                        .disabled(!u.isActif())
                        .build())
                .orElseThrow(() -> new UsernameNotFoundException("Utilisateur introuvable : " + email));
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   JwtAuthenticationFilter jwtFilter) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/index.html", "/css/**", "/js/**").permitAll()
                .requestMatchers("/api/auth/**").permitAll()
                // Dashboard : SCOLARITE, COMPTABLE, DIRECTEUR_ETUDES (interdit à ETUDIANT)
                .requestMatchers("/api/dashboard").hasAnyRole("SCOLARITE", "COMPTABLE", "DIRECTEUR_ETUDES")
                // Paiements & Impayés : uniquement COMPTABLE
                .requestMatchers("/api/paiements/**").hasRole("COMPTABLE")
                // Inscriptions : GET pour SCOLARITE et DIRECTEUR_ETUDES, POST uniquement pour SCOLARITE
                .requestMatchers(HttpMethod.GET, "/api/inscriptions/**").hasAnyRole("SCOLARITE", "DIRECTEUR_ETUDES")
                .requestMatchers(HttpMethod.POST, "/api/inscriptions/**").hasRole("SCOLARITE")
                .requestMatchers("/api/inscriptions/**").hasRole("SCOLARITE")
                // Catalogue : GET pour tous les connectés, POST et DELETE uniquement pour SCOLARITE
                .requestMatchers(HttpMethod.GET, "/api/catalogue/**").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/catalogue/**").hasRole("SCOLARITE")
                .requestMatchers(HttpMethod.DELETE, "/api/catalogue/**").hasRole("SCOLARITE")
                .requestMatchers("/api/catalogue/**").hasRole("SCOLARITE")
                // Notes : délibération pour DIRECTEUR_ETUDES, saisie pour SCOLARITE, relevé pour tous sauf COMPTABLE
                .requestMatchers(HttpMethod.POST, "/api/notes/deliberer/**").hasRole("DIRECTEUR_ETUDES")
                .requestMatchers(HttpMethod.POST, "/api/notes").hasRole("SCOLARITE")
                .requestMatchers(HttpMethod.GET, "/api/notes/releve/**").hasAnyRole("SCOLARITE", "DIRECTEUR_ETUDES", "ETUDIANT")
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}