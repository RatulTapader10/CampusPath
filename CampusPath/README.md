# CampusPath

CampusPath is a campus placement portal with a Java 25 and Spring Boot backend, a React frontend, MongoDB persistence, and JWT authentication. Spring Boot serves both the website and API on port 3000.

## Run locally

Install a Java 25 JDK, Maven 3.9+, Node.js 22 or newer, and MongoDB Community Server. Start MongoDB locally or use a MongoDB Atlas connection string.

```bash
npm ci --prefix frontend
npm run build --prefix frontend
mvn package

export MONGODB_URI='mongodb://localhost:27017/campus_placement'
export JWT_SECRET="$(openssl rand -hex 32)"
export ADMIN_EMAIL='placement@your-college.edu'
read -rsp 'New administrator password: ' ADMIN_PASSWORD
export ADMIN_PASSWORD
java -jar target/placement-1.0.0.jar
```

Open http://localhost:3000. Use an administrator password between 8 and 72 bytes. The server creates the administrator on the first startup for that email. Keep the same JWT secret across restarts to preserve existing sessions. Use a separate MongoDB database for demo data.

To start with sample data and open the student dashboard on first visit, start the jar with `DEMO_ENABLED=true`. That setting makes the sample student account accessible to anyone who can reach the server. Use the default `DEMO_ENABLED=false` with real student data.

For frontend development, keep Spring Boot running on port 3000 and run `npm run dev --prefix frontend`. Vite proxies API requests to Spring Boot.

## Placement workflow

1. Students register with their department, CGPA, and graduation year. Companies register with their employer details.
2. The administrator reviews companies in **Companies** and approves them before they can post.
3. Approved companies and administrators publish drives with a deadline, minimum CGPA, eligible department, and optional multiple-choice aptitude questions.
4. Eligible students apply once per drive. If the drive has a test, they submit one attempt and receive their score immediately.
5. The drive owner or an administrator schedules an interview and publishes the selection decision. Students see both updates from their dashboard.
6. Administrators can view the count of unique students selected, the overall placement rate, and results by department in **Statistics**.

Passwords are stored as BCrypt hashes. The API enforces eligibility, drive ownership, role permissions, and valid application status transitions. Companies can see applicants to their own drives.
