package campus;

import static com.mongodb.client.model.Filters.*;
import static com.mongodb.client.model.Updates.set;
import static org.springframework.http.HttpStatus.*;

import com.mongodb.ErrorCategory;
import com.mongodb.MongoWriteException;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.IndexOptions;
import jakarta.annotation.PostConstruct;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class Portal {
    private final MongoTemplate db;
    private final JwtEncoder jwt;
    private final BCryptPasswordEncoder passwords;
    @Value("${ADMIN_EMAIL:}") private String adminEmail;
    @Value("${ADMIN_PASSWORD:}") private String adminPassword;
    @Value("${DEMO_ENABLED:false}") private boolean demo;

    Portal(MongoTemplate db, JwtEncoder jwt, BCryptPasswordEncoder passwords) {
        this.db = db;
        this.jwt = jwt;
        this.passwords = passwords;
    }

    @PostConstruct
    void initialize() {
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var userIndex = executor.submit(() ->
                collection("users").createIndex(new Document("email", 1), new IndexOptions().unique(true)));
            var applicationIndex = executor.submit(() ->
                collection("applications").createIndex(new Document("student", 1).append("job", 1),
                    new IndexOptions().unique(true)));
            userIndex.get();
            applicationIndex.get();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while creating MongoDB indexes.", e);
        } catch (ExecutionException e) {
            throw new IllegalStateException("Failed to create MongoDB indexes.", e.getCause());
        }
        if (!adminEmail.isBlank() && !adminPassword.isBlank()) {
            String email = email(adminEmail);
            if (collection("users").find(eq("email", email)).first() == null) {
                insert("users", new Document("name", "Placement Admin").append("email", email)
                    .append("role", "ADMIN").append("password", hash(adminPassword)));
            }
        }
        if (demo) seedDemo();
    }

    @PostMapping("/auth/register")
    Map<String, Object> register(@RequestBody Document input) {
        String role = required(input, "role");
        if (!List.of("STUDENT", "COMPANY").contains(role)) throw bad("Choose student or company.");
        Document user = new Document("name", required(input, "name")).append("email", email(required(input, "email")))
            .append("role", role).append("password", hash(required(input, "password")));
        if (role.equals("STUDENT")) {
            user.append("department", required(input, "department")).append("cgpa", number(input, "cgpa", 0, 10))
                .append("graduationYear", integer(input, "graduationYear", 2000, 2100));
        }
        if (role.equals("COMPANY")) user.append("company", required(input, "company")).append("approved", false);
        insert("users", user);
        return session(user);
    }

    @PostMapping("/auth/login")
    Map<String, Object> login(@RequestBody Document input) {
        Document user = collection("users").find(eq("email", email(required(input, "email")))).first();
        if (user == null || !passwords.matches(required(input, "password"), user.getString("password"))) {
            throw new ResponseStatusException(UNAUTHORIZED, "Invalid email or password.");
        }
        return session(user);
    }

    @PostMapping("/auth/demo")
    Map<String, Object> demoLogin() {
        if (!demo) throw new ResponseStatusException(NOT_FOUND);
        return session(find("users", "demo-student"));
    }

    @GetMapping("/auth/options")
    Map<String, Boolean> options() { return Map.of("demoEnabled", demo); }

    @GetMapping("/dashboard")
    Map<String, Object> dashboard(@AuthenticationPrincipal Jwt token) {
        Document me = user(token);
        String role = me.getString("role");
        List<Document> jobs = collection("jobs").find(role.equals("COMPANY")
            ? eq("owner", id(me)) : new Document()).sort(new Document("created", -1)).into(new ArrayList<>());
        List<Document> applications = switch (role) {
            case "ADMIN" -> collection("applications").find().into(new ArrayList<>());
            case "COMPANY" -> collection("applications").find(in("job", jobs.stream().map(Portal::id).toList())).into(new ArrayList<>());
            default -> collection("applications").find(eq("student", id(me))).into(new ArrayList<>());
        };
        List<Document> safeJobs = jobs.stream().map(j -> {
            Document copy = new Document(j);
            copy.put("hasTest", !questions(j).isEmpty());
            copy.remove("questions");
            if (role.equals("ADMIN") || (role.equals("COMPANY") && id(me).equals(j.getString("owner")))) {
                copy.put("questionCount", questions(j).size());
            }
            if (role.equals("STUDENT")) copy.put("eligible", eligible(me, j));
            return copy;
        }).toList();
        List<Document> companies = role.equals("ADMIN") ? collection("users").find(eq("role", "COMPANY"))
            .into(new ArrayList<>()).stream().map(Portal::safeUser).toList() : List.of();
        List<Document> students = role.equals("ADMIN") ? collection("users").find(eq("role", "STUDENT"))
            .into(new ArrayList<>()).stream().map(Portal::safeUser).toList() : List.of();
        long placed = applications.stream().filter(a -> "Selected".equals(a.getString("status")))
            .map(a -> a.getString("student")).distinct().count();
        return Map.of("user", safeUser(me), "jobs", safeJobs, "applications", applications,
            "companies", companies, "students", students, "placed", placed);
    }

    @PostMapping("/companies/{id}/approve")
    void approve(@AuthenticationPrincipal Jwt token, @PathVariable String id) {
        requireRole(user(token), "ADMIN");
        if (collection("users").updateOne(and(eq("_id", id), eq("role", "COMPANY")), set("approved", true)).getMatchedCount() == 0)
            throw new ResponseStatusException(NOT_FOUND, "Company not found.");
    }

    @PostMapping("/jobs")
    Document post(@AuthenticationPrincipal Jwt token, @RequestBody Document input) {
        Document me = user(token);
        requireRole(me, "COMPANY", "ADMIN");
        if ("COMPANY".equals(me.getString("role")) && !Boolean.TRUE.equals(me.getBoolean("approved"))) {
            throw new ResponseStatusException(FORBIDDEN, "Your company registration is awaiting approval.");
        }
        String deadline = required(input, "deadline");
        try {
            if (LocalDate.parse(deadline).isBefore(LocalDate.now(java.time.ZoneOffset.UTC))) throw bad("Choose a current or future deadline.");
        } catch (java.time.format.DateTimeParseException ex) { throw bad("Enter a valid deadline."); }
        Document job = new Document("owner", id(me))
            .append("company", "ADMIN".equals(me.getString("role")) ? required(input, "company") : me.getString("company"))
            .append("title", required(input, "title")).append("location", required(input, "location"))
            .append("type", required(input, "type")).append("description", required(input, "description"))
            .append("deadline", deadline).append("department", required(input, "department"))
            .append("minCgpa", number(input, "minCgpa", 0, 10)).append("created", Instant.now().toString());
        Object raw = input.get("questions");
        List<Document> test = new ArrayList<>();
        if (raw instanceof List<?> rows) {
            if (rows.size() > 50) throw bad("A test can include up to 50 questions.");
            for (Object row : rows) {
                if (!(row instanceof Map<?, ?> item) || !(item.get("options") instanceof List<?> options)
                    || options.size() != 4 || options.stream().anyMatch(o -> !(o instanceof String s) || s.isBlank())) {
                    throw bad("Each test question needs four answer choices.");
                }
                Document question = new Document("prompt", item.get("prompt")).append("correct", item.get("correct"));
                test.add(new Document("prompt", required(question, "prompt")).append("options", options)
                    .append("correct", integer(question, "correct", 0, 3)));
            }
        }
        job.put("questions", test);
        insert("jobs", job);
        return new Document("_id", id(job));
    }

    @PostMapping("/jobs/{id}/apply")
    void apply(@AuthenticationPrincipal Jwt token, @PathVariable String id) {
        Document me = user(token);
        requireRole(me, "STUDENT");
        Document job = find("jobs", id);
        if (!eligible(me, job)) throw new ResponseStatusException(FORBIDDEN, "This drive is closed or its eligibility criteria are not met.");
        insert("applications", new Document("student", id(me)).append("studentName", me.getString("name"))
            .append("job", id).append("title", job.getString("title")).append("company", job.getString("company"))
            .append("status", "Applied").append("created", Instant.now().toString()));
    }

    @GetMapping("/applications/{id}/test")
    List<Document> test(@AuthenticationPrincipal Jwt token, @PathVariable String id) {
        Document application = ownApplication(user(token), id);
        if (!"Applied".equals(application.getString("status"))) throw bad("The test is unavailable at this stage.");
        List<Document> test = questions(find("jobs", application.getString("job")));
        if (test.isEmpty()) throw new ResponseStatusException(NOT_FOUND, "This drive has no aptitude test.");
        return test.stream().map(q -> new Document("prompt", q.getString("prompt")).append("options", q.get("options"))).toList();
    }

    @PostMapping("/applications/{id}/test")
    Document submit(@AuthenticationPrincipal Jwt token, @PathVariable String id, @RequestBody Document input) {
        Document application = ownApplication(user(token), id);
        List<Document> test = questions(find("jobs", application.getString("job")));
        if (test.isEmpty() || !(input.get("answers") instanceof List<?> answers) || answers.size() != test.size())
            throw bad("Answer every question.");
        int score = 0;
        for (int index = 0; index < test.size(); index++) {
            int answer = integer(new Document("answer", answers.get(index)), "answer", 0, 3);
            if (test.get(index).getInteger("correct") == answer) score++;
        }
        updateApplication(id, "Applied", new Document("status", "Test completed").append("score", score).append("total", test.size()));
        return new Document("score", score).append("total", test.size());
    }

    @PostMapping("/applications/{id}/interview")
    void interview(@AuthenticationPrincipal Jwt token, @PathVariable String id, @RequestBody Document input) {
        Document app = managedApplication(user(token), id);
        String status = app.getString("status");
        Document job = find("jobs", app.getString("job"));
        if (!(List.of("Test completed", "Interview scheduled").contains(status)
            || ("Applied".equals(status) && questions(job).isEmpty()))) throw bad("The applicant is not ready for an interview.");
        String time = required(input, "interviewAt");
        try {
            if (!Instant.parse(time).isAfter(Instant.now())) throw bad("Choose a future interview time.");
        } catch (java.time.format.DateTimeParseException ex) { throw bad("Enter a valid interview time."); }
        updateApplication(id, status, new Document("status", "Interview scheduled").append("interviewAt", time)
            .append("venue", required(input, "venue")));
    }

    @PostMapping("/applications/{id}/result")
    void result(@AuthenticationPrincipal Jwt token, @PathVariable String id, @RequestBody Document input) {
        Document app = managedApplication(user(token), id);
        String status = app.getString("status");
        String result = required(input, "result");
        if (!List.of("Selected", "Not selected").contains(result)) throw bad("Choose a placement result.");
        if (List.of("Selected", "Not selected").contains(status)) throw bad("The result has already been published.");
        if ("Selected".equals(result) && !"Interview scheduled".equals(status)) throw bad("Schedule an interview first.");
        updateApplication(id, status, new Document("status", result));
    }

    private Document managedApplication(Document me, String id) {
        requireRole(me, "ADMIN", "COMPANY");
        Document app = find("applications", id);
        if ("COMPANY".equals(me.getString("role")) && !id(me).equals(find("jobs", app.getString("job")).getString("owner"))) {
            throw new ResponseStatusException(FORBIDDEN);
        }
        return app;
    }

    private Document ownApplication(Document me, String id) {
        requireRole(me, "STUDENT");
        Document app = find("applications", id);
        if (!id(me).equals(app.getString("student"))) throw new ResponseStatusException(FORBIDDEN);
        return app;
    }

    private void updateApplication(String id, String status, Document fields) {
        if (collection("applications").updateOne(and(eq("_id", id), eq("status", status)),
            new Document("$set", fields)).getMatchedCount() == 0) throw new ResponseStatusException(CONFLICT, "Application has changed. Refresh and try again.");
    }

    private boolean eligible(Document me, Document job) {
        return !LocalDate.parse(job.getString("deadline")).isBefore(LocalDate.now(java.time.ZoneOffset.UTC))
            && ((Number) me.get("cgpa")).doubleValue() >= ((Number) job.get("minCgpa")).doubleValue()
            && ("All departments".equals(job.getString("department")) || job.getString("department").equals(me.getString("department")));
    }

    private MongoCollection<Document> collection(String name) { return db.getCollection(name); }

    private Document find(String name, String id) {
        Document value = collection(name).find(eq("_id", id)).first();
        if (value == null) throw new ResponseStatusException(NOT_FOUND, "Record not found.");
        return value;
    }

    private void insert(String name, Document value) {
        value.putIfAbsent("_id", UUID.randomUUID().toString());
        try { collection(name).insertOne(value); }
        catch (MongoWriteException ex) {
            if (ex.getError().getCategory() == ErrorCategory.DUPLICATE_KEY)
                throw new ResponseStatusException(CONFLICT, "This record already exists.");
            throw ex;
        }
    }

    private Document user(Jwt token) {
        Document me = collection("users").find(eq("email", token.getSubject())).first();
        if (me == null) throw new ResponseStatusException(UNAUTHORIZED);
        return me;
    }

    private Map<String, Object> session(Document user) {
        return Map.of("token", Placement.token(jwt, user.getString("email")), "user", safeUser(user));
    }

    private static Document safeUser(Document user) {
        Document copy = new Document(user);
        copy.remove("password");
        return copy;
    }

    private static String id(Document value) { return value.getString("_id"); }
    private static List<Document> questions(Document job) { return job.getList("questions", Document.class, List.of()); }
    private static ResponseStatusException bad(String message) { return new ResponseStatusException(BAD_REQUEST, message); }

    private static void requireRole(Document user, String... roles) {
        if (!List.of(roles).contains(user.getString("role"))) throw new ResponseStatusException(FORBIDDEN);
    }

    private String hash(String raw) {
        int bytes = raw.getBytes(java.nio.charset.StandardCharsets.UTF_8).length;
        if (bytes < 8 || bytes > 72) throw bad("Use a password between 8 and 72 bytes.");
        return passwords.encode(raw);
    }

    private static String email(String raw) {
        String normalized = raw.trim().toLowerCase(Locale.ROOT);
        if (!normalized.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) throw bad("Enter a valid email address.");
        return normalized;
    }

    private static String required(Document input, String field) {
        if (!(input.get(field) instanceof String value) || value.isBlank() || value.length() > 6000)
            throw bad("Enter a valid " + field + ".");
        return field.equals("password") ? value : value.trim();
    }

    private static double number(Document input, String field, double minimum, double maximum) {
        if (!(input.get(field) instanceof Number value) || !Double.isFinite(value.doubleValue())
            || value.doubleValue() < minimum || value.doubleValue() > maximum) throw bad("Enter a valid " + field + ".");
        return value.doubleValue();
    }

    private static int integer(Document input, String field, int minimum, int maximum) {
        double value = number(input, field, minimum, maximum);
        if (value != (int) value) throw bad("Enter a valid " + field + ".");
        return (int) value;
    }

    private void seedDemo() {
        seed("users", new Document("_id", "demo-student").append("email", "asha@demo.campus")
            .append("password", hash(UUID.randomUUID().toString())).append("name", "Asha Sharma").append("role", "STUDENT")
            .append("department", "Computer Science").append("cgpa", 8.6).append("graduationYear", LocalDate.now().getYear() + 1));
        String[][] drives = {
            {"google", "Google", "Software Engineer Intern", "Bengaluru, IN", "Internship", "All departments", "8.0"},
            {"microsoft", "Microsoft", "Associate Software Engineer", "Hyderabad, IN", "Full-time", "Computer Science", "8.0"},
            {"amazon", "Amazon", "Cloud Support Associate", "Bengaluru, IN", "Full-time", "All departments", "7.0"},
            {"infosys", "Infosys", "Systems Engineer", "Pune, IN", "Full-time", "All departments", "7.0"}
        };
        for (int i = 0; i < drives.length; i++) {
            String[] drive = drives[i];
            List<Document> test = List.of(
                new Document("prompt", "What is the next number in the sequence 3, 6, 12, 24?").append("options", List.of("36", "42", "48", "54")).append("correct", 2),
                new Document("prompt", "What is 15% of 240?").append("options", List.of("24", "36", "42", "54")).append("correct", 1));
            seed("jobs", new Document("_id", drive[0]).append("company", drive[1]).append("title", drive[2])
                .append("location", drive[3]).append("type", drive[4]).append("department", drive[5]).append("owner", "demo")
                .append("minCgpa", Double.parseDouble(drive[6])).append("description", "Apply for the " + drive[2] + " campus drive at " + drive[1] + ".")
                .append("created", Instant.now().minusSeconds(i * 60L).toString())
                .append("deadline", LocalDate.now().plusDays(10 + i * 4).toString()).append("questions", test));
        }
        seed("applications", demoApplication("demo-amazon", "amazon", "Amazon", "Cloud Support Associate", "Interview scheduled")
            .append("interviewAt", Instant.now().plusSeconds(691200).truncatedTo(java.time.temporal.ChronoUnit.HOURS).toString())
            .append("venue", "Placement Cell · Room 204").append("score", 2).append("total", 2));
        seed("applications", demoApplication("demo-infosys", "infosys", "Infosys", "Systems Engineer", "Applied"));
    }

    private Document demoApplication(String id, String job, String company, String title, String status) {
        return new Document("_id", id).append("student", "demo-student").append("studentName", "Asha Sharma")
            .append("job", job).append("company", company).append("title", title).append("status", status)
            .append("created", Instant.now().toString());
    }

    private void seed(String name, Document value) {
        collection(name).updateOne(eq("_id", id(value)), new Document("$setOnInsert", value),
            new com.mongodb.client.model.UpdateOptions().upsert(true));
    }
}
