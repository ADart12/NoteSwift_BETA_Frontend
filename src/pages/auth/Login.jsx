// LeftPanel removed per new design
import LoginForm from "../../components/loginCompo/LoginForm";


const Login = () => {
  return (
    <div className="min-h-screen bg-[#eef5ff] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8">



        <LoginForm />

      </div>
    </div>
  );
};

export default Login;