# Poultry Farm Operations Tracker

A mobile-first web application for tracking expenses, sales, and profits for poultry farming operations. Built with React, Supabase, and Tailwind CSS.

## Features

### Dashboard
- Overview of total breeds, revenue, expenses, and net profit
- Color-coded profit/loss indicators
- Recent activity feed with last 5 transactions
- Responsive summary cards

### Breed Management
- Create and manage poultry breeds/batches
- Edit and delete breed information
- Card-based layout for easy viewing

### Expense Tracker
- Record expenses by category (feed, medicine, utilities, other)
- Associate expenses with specific breeds
- Filter expenses by category
- View expense history with category icons

### Sales Tracker
- Record poultry sales with weight and price per kg
- Auto-calculated total revenue
- Associate sales with specific breeds
- View sales history with detailed information

### Authentication
- Email/password authentication via Supabase Auth
- Protected routes for authenticated users
- Row Level Security (RLS) ensuring users only see their own data

## Tech Stack

- **Frontend:** React 18 with Vite
- **Backend:** Supabase (PostgreSQL + Auth)
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Routing:** React Router DOM v6

## Project Structure

```
├── src/
│   ├── components/
│   │   ├── Layout.jsx          # App layout with navigation
│   │   └── ProtectedRoute.jsx  # Route protection wrapper
│   ├── contexts/
│   │   └── AuthContext.jsx     # Authentication context
│   ├── lib/
│   │   └── supabaseClient.js   # Supabase client configuration
│   ├── pages/
│   │   ├── Login.jsx           # Login/Sign up page
│   │   ├── Dashboard.jsx       # Main dashboard
│   │   ├── Breeds.jsx          # Breed management
│   │   ├── Expenses.jsx        # Expense tracker
│   │   └── Sales.jsx           # Sales tracker
│   ├── App.jsx                 # Main app with routing
│   ├── index.css               # Global styles
│   └── main.jsx                # App entry point
├── supabase/
│   └── schema.sql              # Database schema and RLS policies
└── .env.example                # Environment variables template
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- A Supabase account (free tier works fine)

### Step 1: Set up Supabase

1. Go to [Supabase](https://supabase.com) and create a new project
2. Once your project is ready, go to the SQL Editor
3. Copy the contents of `supabase/schema.sql` and run it in the SQL Editor
4. This will create the database tables and RLS policies

### Step 2: Configure Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Get your Supabase credentials:
   - Go to Project Settings → API in your Supabase dashboard
   - Copy the "Project URL" and "anon public" API key

3. Update `.env` with your credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Run the Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Step 5: Create Your First Account

1. Navigate to the app in your browser
2. Click "Create Account" to sign up
3. Check your email for the verification link (if email confirmation is enabled)
4. Log in and start tracking your poultry operations!

## Mobile-First Design

The app is designed with a mobile-first approach:
- Fixed bottom navigation bar on mobile devices
- Touch-friendly button sizes (min 44px)
- Responsive grid layouts
- Optimized for phones and tablets
- Desktop view includes a side navigation menu

## Security Features

- **Row Level Security (RLS):** Users can only access their own data
- **Authentication:** Secure email/password auth via Supabase
- **Protected Routes:** All app pages require authentication
- **Data Validation:** Input validation on all forms

## Customization

### Styling

The app uses Tailwind CSS with custom farm-themed colors:
- `farm-green`: Primary green color palette
- `farm-amber`: Secondary amber/gold palette

Modify `tailwind.config.js` to customize colors.

### Categories

Expense categories are defined in `src/pages/Expenses.jsx`. Add or modify categories in the `EXPENSE_CATEGORIES` array.

## Deployment

### Build for Production

```bash
npm run build
```

### Deploy to Vercel

1. Push your code to GitHub
2. Connect your repository to [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy!

### Deploy to Netlify

1. Push your code to GitHub
2. Connect your repository to [Netlify](https://netlify.com)
3. Add environment variables in Netlify dashboard
4. Deploy!

## Database Schema

### Tables

**breeds**
- `id`: UUID (Primary Key)
- `user_id`: UUID (References auth.users)
- `name`: Text
- `description`: Text
- `created_at`: Timestamp

**expenses**
- `id`: UUID (Primary Key)
- `user_id`: UUID (References auth.users)
- `breed_id`: UUID (References breeds, nullable)
- `category`: Enum ('feed', 'medicine', 'utilities', 'other')
- `amount`: Numeric
- `date`: Date
- `notes`: Text
- `created_at`: Timestamp

**sales**
- `id`: UUID (Primary Key)
- `user_id`: UUID (References auth.users)
- `breed_id`: UUID (References breeds)
- `weight_kg`: Numeric
- `price_per_kg`: Numeric
- `total_revenue`: Numeric (Auto-calculated)
- `date`: Date
- `notes`: Text
- `created_at`: Timestamp

## Troubleshooting

### "Failed to fetch" errors
- Check that your Supabase URL and anon key are correct in `.env`
- Ensure RLS policies are properly set up
- Check browser console for detailed error messages

### Authentication issues
- Make sure email confirmation is properly configured in Supabase Auth settings
- Check that the user is confirmed in the Supabase dashboard

### Database errors
- Verify all tables were created by running the schema.sql
- Check that RLS policies are enabled

## License

MIT License - feel free to use this for your own poultry farm or modify as needed!

## Support

For issues or questions:
1. Check the [Supabase documentation](https://supabase.com/docs)
2. Review the [React documentation](https://react.dev)
3. Check [Tailwind CSS documentation](https://tailwindcss.com/docs)

Happy farming! 🐔
