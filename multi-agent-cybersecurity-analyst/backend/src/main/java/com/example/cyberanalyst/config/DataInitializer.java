package com.example.cyberanalyst.config;

import com.example.cyberanalyst.auth.Role;
import com.example.cyberanalyst.auth.UserAccount;
import com.example.cyberanalyst.auth.UserAccountRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds a local administrator account for first-run development.
 */
@Component
public class DataInitializer implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final AppProperties properties;
    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(AppProperties properties, UserAccountRepository userRepository, PasswordEncoder passwordEncoder) {
        this.properties = properties;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.existsByEmailIgnoreCase(properties.adminEmail())) {
            return;
        }
        UserAccount admin = new UserAccount();
        admin.setEmail(properties.adminEmail().toLowerCase());
        admin.setPasswordHash(passwordEncoder.encode(properties.adminPassword()));
        admin.setRole(Role.ADMINISTRATOR);
        userRepository.save(admin);
        log.info("Seeded administrator account {}", properties.adminEmail());
    }
}
