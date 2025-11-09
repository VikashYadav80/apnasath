package com.apnasath.config;

import com.apnasath.model.Society;
import com.apnasath.model.User;
import com.apnasath.repository.SocietyRepository;
import com.apnasath.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DemoDataInitializer {

    @Autowired
    private SocietyRepository societyRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Bean
    public CommandLineRunner initDemoData() {
        return args -> {
            System.out.println("🔍 Checking for demo data...");

            // Check if demo society already exists
            if (!societyRepository.existsByRegistrationCode("DEMO123")) {
                System.out.println("📝 Creating demo society...");
                
                Society demoSociety = new Society();
                demoSociety.setName("Demo Apartment");
                demoSociety.setAddress("123 Demo Street, Demo City");
                demoSociety.setCity("Demo City");
                demoSociety.setState("Demo State");
                demoSociety.setPincode("123456");
                demoSociety.setRegistrationCode("DEMO123");
                demoSociety.setTotalFlats(50);
                demoSociety.setTotalBlocks(5);
                demoSociety.setIsActive(true);
                
                Society savedSociety = societyRepository.save(demoSociety);
                System.out.println("✅ Demo society created: " + savedSociety.getName());
                System.out.println("   Registration Code: DEMO123");

                // Create demo user
                if (!userRepository.existsByEmail("demo@test.com")) {
                    System.out.println("👤 Creating demo user...");
                    
                    User demoUser = new User();
                    demoUser.setName("Demo User");
                    demoUser.setEmail("demo@test.com");
                    demoUser.setPhone("9876543210");
                    demoUser.setPassword(passwordEncoder.encode("demo123"));
                    demoUser.setFlatNumber("A-101");
                    demoUser.setSociety(savedSociety);
                    demoUser.setRole(User.UserRole.MEMBER);
                    demoUser.setVerificationStatus(User.VerificationStatus.VERIFIED);
                    demoUser.setIsActive(true);
                    
                    User savedUser = userRepository.save(demoUser);
                    System.out.println("✅ Demo user created:");
                    System.out.println("   Email: demo@test.com");
                    System.out.println("   Password: demo123");
                    System.out.println("   Flat: A-101");
                }
            } else {
                System.out.println("✅ Demo data already exists");
                System.out.println("   Society Code: DEMO123");
                System.out.println("   Login Email: demo@test.com");
                System.out.println("   Password: demo123");
            }
        };
    }
}
