package com.eventhub.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.util.HtmlUtils;

import java.time.format.DateTimeFormatter;
import java.util.Locale;

import com.eventhub.repository.RegistrationRepository;

/**
 * Sends the confirmation email AFTER the registration transaction has committed, on a
 * background thread. A mail failure can never undo or delay a registration.
 */
@Service
public class RegistrationEmailService {

    private static final Logger log = LoggerFactory.getLogger(RegistrationEmailService.class);
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("EEE, d MMM yyyy, h:mm a", Locale.ENGLISH);

    private final JavaMailSender mailSender;
    private final RegistrationRepository registrationRepository;
    private final String mailUsername;
    private final String mailFrom;
    private final String frontendUrl;

    public RegistrationEmailService(JavaMailSender mailSender,
                                    RegistrationRepository registrationRepository,
                                    @Value("${spring.mail.username:}") String mailUsername,
                                    @Value("${MAIL_FROM:}") String mailFrom,
                                    @Value("${app.frontend-url}") String frontendUrl) {
        this.mailSender = mailSender;
        this.registrationRepository = registrationRepository;
        this.mailUsername = mailUsername == null ? "" : mailUsername.trim();
        this.mailFrom = mailFrom == null ? "" : mailFrom.trim();
        this.frontendUrl = frontendUrl;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onRegistrationConfirmed(RegistrationConfirmedEvent event) {
        String subjectTitle = event.eventTitle().replaceAll("[\\r\\n]+", " ");
        String subject = "Registration confirmed: " + subjectTitle;
        String pageUrl = frontendUrl + "/event/" + event.eventSlug();
        String when = event.startDateTime().format(DATE_FORMAT) + " - " + event.endDateTime().format(DATE_FORMAT);

        String plain = "Hi " + event.fullName() + ",\n\n"
                + "You're registered for " + event.eventTitle() + "!\n\n"
                + "Registration ID: " + event.registrationCode() + "\n"
                + "Ticket: " + event.ticketName() + "\n"
                + "When: " + when + "\n"
                + "Where: " + event.venue() + "\n\n"
                + "Event page: " + pageUrl + "\n\n"
                + "Please keep this email. You may be asked for your Registration ID at check-in.\n";

        String html = "<div style=\"font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0f172a\">"
                + "<h2 style=\"color:#4f46e5\">You're registered!</h2>"
                + "<p>Hi " + esc(event.fullName()) + ",</p>"
                + "<p>Your registration for <strong>" + esc(event.eventTitle()) + "</strong> is confirmed.</p>"
                + "<div style=\"background:#eef2ff;border-radius:12px;padding:16px;margin:16px 0;text-align:center\">"
                + "<div style=\"font-size:12px;color:#4338ca;text-transform:uppercase;letter-spacing:1px\">Registration ID</div>"
                + "<div style=\"font-size:26px;font-weight:bold;letter-spacing:2px;color:#312e81\">"
                + esc(event.registrationCode()) + "</div></div>"
                + "<table style=\"width:100%;font-size:14px;border-collapse:collapse\">"
                + row("Ticket", event.ticketName())
                + row("When", when)
                + row("Where", event.venue())
                + "</table>"
                + "<p style=\"margin-top:20px\"><a href=\"" + esc(pageUrl) + "\" style=\"color:#4f46e5\">View the event page</a></p>"
                + "<p style=\"font-size:12px;color:#64748b\">Please keep this email. You may be asked for your "
                + "Registration ID at check-in.</p></div>";

        if (mailUsername.isEmpty()) {
            log.info("Mail is not configured (spring.mail.username is empty). Confirmation email NOT sent. "
                    + "Would have sent to {} with subject \"{}\":\n{}", event.email(), subject, plain);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(resolveFromAddress());
            helper.setTo(event.email());
            helper.setSubject(subject);
            helper.setText(plain, html);
            mailSender.send(message);

            registrationRepository.markConfirmationEmailSent(event.registrationId());
            log.info("Confirmation email sent to {} for registration {}", event.email(), event.registrationCode());
        } catch (Exception ex) {
            log.warn("Could not send confirmation email for registration {}: {}",
                    event.registrationCode(), ex.getMessage());
        }
    }

    private String resolveFromAddress() {
        if (!mailFrom.isEmpty()) {
            return mailFrom;
        }
        return mailUsername.contains("@") ? mailUsername : "no-reply@eventhub.local";
    }

    private String row(String label, String value) {
        return "<tr><td style=\"padding:6px 0;color:#64748b;width:80px\">" + esc(label) + "</td>"
                + "<td style=\"padding:6px 0\">" + esc(value) + "</td></tr>";
    }

    private String esc(String value) {
        return HtmlUtils.htmlEscape(value == null ? "" : value);
    }
}