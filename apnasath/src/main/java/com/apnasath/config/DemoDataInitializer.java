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

                // Create demo admin user
                if (!userRepository.existsByEmail("demo@test.com")) {
                    System.out.println("👤 Creating demo admin user...");
                    
                    User demoAdmin = new User();
                    demoAdmin.setName("Demo Admin");
                    demoAdmin.setEmail("demo@test.com");
                    demoAdmin.setPhone("9876543210");
                    demoAdmin.setPassword(passwordEncoder.encode("demo123"));
                    demoAdmin.setFlatNumber("A-101");
                    demoAdmin.setSociety(savedSociety);
                    demoAdmin.setRole(User.UserRole.ADMIN);
                    demoAdmin.setVerificationStatus(User.VerificationStatus.VERIFIED);
                    demoAdmin.setIsActive(true);
                    
                    User savedAdmin = userRepository.save(demoAdmin);
                    System.out.println("✅ Demo admin created:");
                    System.out.println("   Email: demo@test.com");
                    System.out.println("   Password: demo123");
                    System.out.println("   Role: ADMIN");
                    System.out.println("   Flat: A-101");
                }
                
                // Create demo regular member
                if (!userRepository.existsByEmail("member@test.com")) {
                    System.out.println("👤 Creating demo member user...");
                    
                    User demoMember = new User();
                    demoMember.setName("Demo Member");
                    demoMember.setEmail("member@test.com");
                    demoMember.setPhone("9876543211");
                    demoMember.setPassword(passwordEncoder.encode("member123"));
                    demoMember.setFlatNumber("B-202");
                    demoMember.setSociety(savedSociety);
                    demoMember.setRole(User.UserRole.MEMBER);
                    demoMember.setVerificationStatus(User.VerificationStatus.VERIFIED);
                    demoMember.setIsActive(true);
                    
                    User savedMember = userRepository.save(demoMember);
                    System.out.println("✅ Demo member created:");
                    System.out.println("   Email: member@test.com");
                    System.out.println("   Password: member123");
                    System.out.println("   Role: MEMBER");
                }
                
                // Create pending member for testing verification
                if (!userRepository.existsByEmail("pending@test.com")) {
                    System.out.println("👤 Creating pending member for testing...");
                    
                    User pendingMember = new User();
                    pendingMember.setName("Pending User");
                    pendingMember.setEmail("pending@test.com");
                    pendingMember.setPhone("9876543212");
                    pendingMember.setPassword(passwordEncoder.encode("pending123"));
                    pendingMember.setFlatNumber("C-303");
                    pendingMember.setSociety(savedSociety);
                    pendingMember.setRole(User.UserRole.MEMBER);
                    pendingMember.setVerificationStatus(User.VerificationStatus.PENDING);
                    pendingMember.setIsActive(true);
                    
                    User savedPending = userRepository.save(pendingMember);
                    System.out.println("✅ Pending member created:");
                    System.out.println("   Email: pending@test.com");
                    System.out.println("   Status: PENDING (for admin verification testing)");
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
